import { useState, useSyncExternalStore } from 'react';

/**
 * Capability detection that decides how much ambient motion the patrika can afford.
 *
 *   'full' → all diya flicker, petal drift and page-turn depth effects
 *   'lite' → low-end device or Save-Data: fewer petals, static diya glow, simpler turns
 *   'none' → prefers-reduced-motion: no ambient loops, page changes cross-fade
 *
 * Append `?motion=full|lite|none` to the URL to force a level while testing.
 */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const LOW_END_LIMITS = { cores: 4, memoryGb: 4 };
const SLOW_NETWORKS = new Set(['slow-2g', '2g']);
const LEVELS = new Set(['full', 'lite', 'none']);

function getConnection() {
  return typeof navigator === 'undefined' ? undefined : navigator.connection;
}

/** Pure check so it can be unit-tested with a fake navigator. */
export function detectLowEndDevice(nav = typeof navigator === 'undefined' ? {} : navigator) {
  const cores = nav.hardwareConcurrency;
  const memoryGb = nav.deviceMemory;
  const saveData = nav.connection?.saveData === true;
  const slowNetwork = SLOW_NETWORKS.has(nav.connection?.effectiveType);
  const fewCores = typeof cores === 'number' && cores > 0 && cores <= LOW_END_LIMITS.cores;
  const lowMemory = typeof memoryGb === 'number' && memoryGb > 0 && memoryGb <= LOW_END_LIMITS.memoryGb;
  return { lowEnd: fewCores || lowMemory || saveData || slowNetwork, saveData, cores, memoryGb };
}

function subscribeReducedMotion(onChange) {
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}
const getReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;

function subscribeConnection(onChange) {
  const connection = getConnection();
  connection?.addEventListener?.('change', onChange);
  return () => connection?.removeEventListener?.('change', onChange);
}
const getSaveData = () => getConnection()?.saveData === true;

function readForcedLevel() {
  if (typeof window === 'undefined') return null;
  const forced = new URLSearchParams(window.location.search).get('motion');
  return LEVELS.has(forced) ? forced : null;
}

export function useDevicePerf() {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  // Save-Data can be toggled while the page is open; hardware never changes.
  const saveData = useSyncExternalStore(subscribeConnection, getSaveData, () => false);
  const [hardware] = useState(() => detectLowEndDevice());
  const [forcedLevel] = useState(readForcedLevel);

  const lowEnd = hardware.lowEnd || saveData;
  const motionLevel = forcedLevel ?? (reducedMotion ? 'none' : lowEnd ? 'lite' : 'full');

  return { reducedMotion, lowEnd, saveData, motionLevel };
}
