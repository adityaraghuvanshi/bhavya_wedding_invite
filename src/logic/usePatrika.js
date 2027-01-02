import { useCallback, useEffect, useMemo, useState } from 'react';
import { ARTWORK, AUDIO_CONFIG, COUPLE, EVENT_TIME, INVOCATION, PATRIKA_PAGES, WELCOME } from '../constants/weddingData';
import { buildTimeline, liveSchedule } from './eventTimeline';
import { useIstClock } from './useIstClock';
import { layerImages } from '../constants/artworkLayers';
import { previewFor } from '../constants/artworkPreviews';
import { subjectOf } from './coverFocus';
import { useAudioPlayer } from './useAudioPlayer';
import { useDevicePerf } from './useDevicePerf';
import { usePatrikaLoader, usePreloadNeighbours } from './usePatrikaLoader';
import { usePatrikaNavigation } from './usePatrikaNavigation';
import { withScheduleLabels } from './formatSchedule';
import { useStageLayout } from './useStageLayout';

const PAGES = PATRIKA_PAGES.map(withScheduleLabels).map((page) => ({
  ...page,
  // Figures added over the painting (artworkLayers) show on the flat picture too.
  image: page.layers?.flat ?? page.image,
  preview: previewFor(page.image),
  // The couple's place in the artwork, so phones crop around them (see coverFocus.js).
  subject: subjectOf(page.layers),
  aspect: page.layers?.aspect ?? null,
}));
const PAGE_LABELS = PAGES.map((page) => page.navLabel);
const TIMELINE = buildTimeline(PAGES, EVENT_TIME);
const PAGE_IMAGES = PAGES.map((page) => page.image);
/** Flat pages (weak devices, Save-Data): the plain artwork only, no motion layers. */
const FLAT_PAGES = PAGES.map((page) => ({ ...page, layers: null }));
// What each page actually shows: its layers, or the flat picture when it has none.
const PAGE_ASSETS = PAGES.map((page) => (page.layers ? layerImages(page.layers) : [page.image]));

/** Full screen on browsers that allow it (not iPhone Safari); silently skipped otherwise. */
function enterFullscreen() {
  const root = document.documentElement;
  if (document.fullscreenElement || !root.requestFullscreen) return;
  root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}

const readShowZones = () =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('zones');

/**
 * Single entry point the UI layer consumes: wires data, navigation, audio, loading and
 * device capability together so components only render what they are given.
 */
export function usePatrika() {
  // True once the curtain loader has fully left. The frame-rate probe waits for it, so the
  // loader's own work is never mistaken for a slow phone.
  const [introDone, setIntroDone] = useState(false);
  // True from the moment the curtain starts to open (the first page's words rise in then).
  const [curtainOpen, setCurtainOpen] = useState(false);
  const perf = useDevicePerf(introDone);
  const clock = useIstClock();
  // Always opens on the welcome page (on wedding days it offers a button to that day's occasion).
  const nav = usePatrikaNavigation({ pageCount: PAGES.length, labels: PAGE_LABELS });
  const live = useMemo(() => liveSchedule(TIMELINE, clock), [clock]);
  const audio = useAudioPlayer(AUDIO_CONFIG);
  const loader = usePatrikaLoader({
    firstImages: perf.flat ? [PAGE_IMAGES[0]] : PAGE_ASSETS[0],
    knownAspect: perf.flat ? null : PAGES[0].aspect,
    fallbackAspectRatio: ARTWORK.fallbackAspectRatio,
    timeoutMs: ARTWORK.loaderTimeoutMs,
  });
  // Pages ahead are fetched only once the first page is ready, never competing with it.
  usePreloadNeighbours(perf.flat ? PAGE_IMAGES : PAGE_ASSETS, nav.index, loader.ready);
  const layout = useStageLayout(loader.aspectRatio);
  const [showZones] = useState(readShowZones);

  const { startIfWelcome } = audio;
  const { goNext, isFirst } = nav;

  // Music starts as soon as the patrika has loaded (after the first artwork, so it never
  // slows the first page). Most phone browsers refuse sound before the guest has touched
  // the page: then it starts on their first tap, click or key press anywhere instead.
  // The first attempt waits for the curtain and the first page (on a slow connection the
  // music must not take their bandwidth); a guest's tap starts it at once, whenever it comes.
  useEffect(() => {
    if (loader.ready) startIfWelcome();
  }, [loader.ready, startIfWelcome]);

  // Every touch, click or key press tries again until the music is actually playing (or the
  // guest has paused it): a touch the browser does not count as "interaction" (on some
  // phones, the end of a swipe) is simply followed by one that does.
  const musicSettled = audio.isPlaying || audio.status === 'paused' || audio.status === 'unavailable';
  useEffect(() => {
    if (musicSettled) return undefined;
    const opts = { capture: true };
    const events = ['pointerdown', 'touchstart', 'pointerup', 'touchend', 'click', 'keydown'];
    const unlock = (event) => {
      // A tap on the music button is that button's own business (play / pause).
      if (event.target instanceof Element && event.target.closest('.pk-control')) return;
      startIfWelcome();
    };
    events.forEach((type) => window.addEventListener(type, unlock, opts));
    return () => events.forEach((type) => window.removeEventListener(type, unlock, opts));
  }, [musicSettled, startIfWelcome]);

  /** Next page. Leaving the welcome page also starts the music and takes the patrika full
   * screen (where the browser allows it). */
  const next = useCallback(() => {
    if (isFirst) {
      startIfWelcome();
      enterFullscreen();
    }
    goNext();
  }, [isFirst, startIfWelcome, goNext]);

  return {
    introDone,
    setIntroDone,
    curtainOpen,
    setCurtainOpen,
    pages: perf.flat ? FLAT_PAGES : PAGES,
    invocation: INVOCATION,
    couple: COUPLE,
    welcome: WELCOME,
    live,
    audioTitle: AUDIO_CONFIG.title,
    perf,
    nav,
    audio,
    loader,
    layout,
    showZones,
    next,
  };
}
