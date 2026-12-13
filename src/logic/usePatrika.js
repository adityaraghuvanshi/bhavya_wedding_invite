import { useCallback, useState } from 'react';
import { ARTWORK, AUDIO_CONFIG, COUPLE, INVOCATION, PATRIKA_PAGES, WELCOME } from '../constants/weddingData';
import { layerImages } from '../constants/artworkLayers';
import { useAudioPlayer } from './useAudioPlayer';
import { useDevicePerf } from './useDevicePerf';
import { usePatrikaLoader, usePreloadNeighbours } from './usePatrikaLoader';
import { usePatrikaNavigation } from './usePatrikaNavigation';
import { withScheduleLabels } from './formatSchedule';
import { useStageLayout } from './useStageLayout';

const PAGES = PATRIKA_PAGES.map(withScheduleLabels);
const PAGE_LABELS = PAGES.map((page) => page.navLabel);
const PAGE_IMAGES = PAGES.map((page) => page.image);
const PAGE_ASSETS = PAGES.map((page) => [page.image, ...layerImages(page.layers)]);

const readShowZones = () =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('zones');

/**
 * Single entry point the UI layer consumes: wires data, navigation, audio, loading and
 * device capability together so components only render what they are given.
 */
export function usePatrika() {
  const perf = useDevicePerf();
  const nav = usePatrikaNavigation({ pageCount: PAGES.length, labels: PAGE_LABELS });
  const audio = useAudioPlayer(AUDIO_CONFIG);
  // The page the guest lands on (usually the welcome page, or a #page-N deep link).
  const [landingImage] = useState(() => PAGE_IMAGES[nav.index] ?? PAGE_IMAGES[0]);
  const loader = usePatrikaLoader({
    firstImage: landingImage,
    fallbackAspectRatio: ARTWORK.fallbackAspectRatio,
    timeoutMs: ARTWORK.loaderTimeoutMs,
  });
  usePreloadNeighbours(PAGE_ASSETS, nav.index);
  const layout = useStageLayout(loader.aspectRatio, PAGES.length);
  const [showZones] = useState(readShowZones);

  const { startIfWelcome } = audio;
  const { goNext, goTo } = nav;
  /** "Open Patrika": the guest's first deliberate gesture unlocks music and turns the page. */
  const enterPatrika = useCallback(() => {
    startIfWelcome();
    goNext();
  }, [startIfWelcome, goNext]);
  /** Closing page: turn back to the welcome page. */
  const restart = useCallback(() => goTo(0), [goTo]);

  return {
    pages: PAGES,
    invocation: INVOCATION,
    couple: COUPLE,
    welcome: WELCOME,
    audioTitle: AUDIO_CONFIG.title,
    perf,
    nav,
    audio,
    loader,
    layout,
    showZones,
    enterPatrika,
    restart,
  };
}
