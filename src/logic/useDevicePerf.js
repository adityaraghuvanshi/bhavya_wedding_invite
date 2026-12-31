import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

/**
 * Capability detection that decides how much ambient motion the patrika can afford.
 *
 *   'full' → all diya flicker, petal drift and page-turn depth effects
 *   'lite' → low-end device or Save-Data: fewer petals, static diya glow, simpler turns
 *   'none' → prefers-reduced-motion: no ambient loops, page changes cross-fade
 *
 * Separately, `flat` drops the layered artwork (3D cut-outs, swaying parts) and shows each
 * page as one flat picture: half the images to download and far less for the phone to
 * draw. Used on very weak devices (≤ 2 cores or ≤ 2 GB), with Save-Data or a 2G network,
 * and when the device turns out to be stuttering (see the frame-rate check below).
 *
 * Append `?motion=full|lite|none` to the URL to force a level, and `?flat` (or `?flat=0`)
 * to force flat pages on (off), while testing.
 */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const LOW_END_LIMITS = { cores: 4, memoryGb: 4 };
const VERY_LOW_END_LIMITS = { cores: 2, memoryGb: 2 };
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
  const atMost = (value, limit) => typeof value === 'number' && value > 0 && value <= limit;
  const fewCores = atMost(cores, LOW_END_LIMITS.cores);
  const lowMemory = atMost(memoryGb, LOW_END_LIMITS.memoryGb);
  const veryLowEnd = atMost(cores, VERY_LOW_END_LIMITS.cores) || atMost(memoryGb, VERY_LOW_END_LIMITS.memoryGb);
  return { lowEnd: fewCores || lowMemory || saveData || slowNetwork, veryLowEnd: veryLowEnd || saveData || slowNetwork, saveData, cores, memoryGb };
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

function readForcedFlat() {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (!params.has('flat')) return null;
  return params.get('flat') !== '0';
}

/**
 * Frame-rate check: shortly after the patrika opens, watch ~2.5 s of animation frames.
 * A device that cannot hold ~30 fps gets lighter motion; one under ~20 fps also gets flat
 * pages. The verdict is kept for the visit (sessionStorage), so it does not flip-flop.
 *   'ok' | 'slow' | 'very-slow' | null (not measured yet)
 */
const FPS_PROBE = { delayMs: 900, durationMs: 2500, slowMs: 34, verySlowMs: 50, key: 'pk-fps' };

function readStored(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* private mode: keep it for this page only */
  }
}

const readStoredFps = () => readStored(FPS_PROBE.key);

/**
 * The same check during real page turns (the moments that matter most): the median gap
 * between frames while a page moves. A turn the phone cannot keep at ~25 fps steps the
 * patrika down a level; under ~16 fps it goes flat. It only ever steps down, never back up.
 */
const TURN_PROBE = { slowMs: 40, verySlowMs: 60, key: 'pk-fps-turn' };
const SEVERITY = { ok: 0, slow: 1, 'very-slow': 2 };
const worse = (a, b) => ((SEVERITY[b] ?? -1) > (SEVERITY[a] ?? -1) ? b : a);

export function judgeTurn(gaps) {
  if (!gaps.length) return 'ok';
  const sorted = [...gaps].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return median > TURN_PROBE.verySlowMs ? 'very-slow' : median > TURN_PROBE.slowMs ? 'slow' : 'ok';
}

function useFrameRateProbe(enabled) {
  const [verdict, setVerdict] = useState(readStoredFps);

  useEffect(() => {
    if (!enabled || verdict) return undefined;
    let raf = 0;
    let start = 0;
    let last = 0;
    const gaps = [];
    const finish = () => {
      gaps.sort((a, b) => a - b);
      // The 75th percentile: ignores the odd hiccup, catches steady stutter.
      const typical = gaps[Math.floor(gaps.length * 0.75)] ?? 0;
      const result = typical > FPS_PROBE.verySlowMs ? 'very-slow' : typical > FPS_PROBE.slowMs ? 'slow' : 'ok';
      store(FPS_PROBE.key, result);
      setVerdict(result);
    };
    const tick = (now) => {
      if (document.hidden) {
        // A hidden tab gets no frames: try again when the guest comes back.
        start = 0;
        gaps.length = 0;
      } else if (!start) {
        start = now;
      } else {
        gaps.push(now - last);
        if (now - start >= FPS_PROBE.durationMs) return finish();
      }
      last = now;
      raf = requestAnimationFrame(tick);
      return undefined;
    };
    const timer = setTimeout(() => {
      raf = requestAnimationFrame(tick);
    }, FPS_PROBE.delayMs);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [enabled, verdict]);

  return verdict;
}

export function useDevicePerf(ready = true) {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  // Save-Data can be toggled while the page is open; hardware never changes.
  const saveData = useSyncExternalStore(subscribeConnection, getSaveData, () => false);
  const [hardware] = useState(() => detectLowEndDevice());
  const [forcedLevel] = useState(readForcedLevel);
  const [forcedFlat] = useState(readForcedFlat);
  // Only worth measuring when nothing is forced and the device is not already on the lightest settings.
  const probing = !forcedLevel && forcedFlat === null && !reducedMotion && !hardware.veryLowEnd && !saveData;
  // The idle check only starts once the opening curtain has gone, so its own work is not measured.
  const idleFps = useFrameRateProbe(probing && ready);
  const [turnFps, setTurnFps] = useState(() => readStored(TURN_PROBE.key));
  const reportTurnFrames = useCallback(
    (gaps) => {
      if (!probing) return;
      const verdict = judgeTurn(gaps);
      setTurnFps((prev) => {
        const next = worse(prev, verdict);
        if (next !== prev) store(TURN_PROBE.key, next);
        return next;
      });
    },
    [probing],
  );
  const fps = probing ? worse(idleFps, turnFps) : null;

  const lowEnd = hardware.lowEnd || saveData || fps === 'slow' || fps === 'very-slow';
  const motionLevel = forcedLevel ?? (reducedMotion ? 'none' : lowEnd ? 'lite' : 'full');
  const flat = forcedFlat ?? (hardware.veryLowEnd || saveData || fps === 'very-slow');

  return { reducedMotion, lowEnd, saveData, motionLevel, flat, reportTurnFrames };
}
