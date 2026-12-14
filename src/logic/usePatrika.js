import { useCallback, useEffect, useMemo, useState } from 'react';
import { ARTWORK, AUDIO_CONFIG, COUPLE, EVENT_TIME, INVOCATION, PATRIKA_PAGES, WELCOME } from '../constants/weddingData';
import { buildTimeline, landingPageIndex, liveSchedule } from './eventTimeline';
import { readIstClock, useIstClock } from './useIstClock';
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
const PAGE_ASSETS = PAGES.map((page) => [page.image, ...layerImages(page.layers)]);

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
  const perf = useDevicePerf();
  const clock = useIstClock();
  // On a wedding day, open on the page of what is happening now (IST); otherwise the welcome page.
  const [landingIndex] = useState(() => landingPageIndex(TIMELINE, readIstClock()) ?? 0);
  const nav = usePatrikaNavigation({ pageCount: PAGES.length, labels: PAGE_LABELS, fallbackIndex: landingIndex, today: clock.date });
  const live = useMemo(() => liveSchedule(TIMELINE, clock), [clock]);
  const audio = useAudioPlayer(AUDIO_CONFIG);
  // The page the guest lands on (usually the welcome page, or a #page-N deep link).
  const [landingImage] = useState(() => PAGE_IMAGES[nav.index] ?? PAGE_IMAGES[0]);
  const loader = usePatrikaLoader({
    firstImage: landingImage,
    fallbackAspectRatio: ARTWORK.fallbackAspectRatio,
    timeoutMs: ARTWORK.loaderTimeoutMs,
  });
  usePreloadNeighbours(perf.flat ? PAGE_IMAGES : PAGE_ASSETS, nav.index);
  const layout = useStageLayout(loader.aspectRatio);
  const [showZones] = useState(readShowZones);

  const { startIfWelcome } = audio;
  const { goNext, isFirst } = nav;

  // Music starts as soon as the patrika has loaded (after the first artwork, so it never
  // slows the first page). Most phone browsers refuse sound before the guest has touched
  // the page: then it starts on their first tap, click or key press anywhere instead.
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
    const events = ['pointerup', 'touchend', 'click', 'keydown'];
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
