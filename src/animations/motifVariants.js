import { DURATION, EASE } from './motionConfig';

/* ───────────────────────────── Diya ───────────────────────────── */
// Diya flame and glow flicker: CSS keyframes in index.css (.pk-diya), compositor-only.

/* ───────────────────────── Text reveal ───────────────────────── */
export function getTextRevealContainer(ambient) {
  return {
    hidden: {},
    visible: { transition: { staggerChildren: ambient.textStagger, delayChildren: ambient.textStagger ? 0.18 : 0 } },
  };
}

export function getTextRevealItem(ambient) {
  return {
    // A full `transform` string (not `y`), so the rise runs on the compositor.
    // Hiding is instant: it only happens to pages out of view.
    hidden: { opacity: 0, transform: `translateY(${ambient.textRise}px)`, transition: { duration: 0 } },
    visible: { opacity: 1, transform: 'translateY(0px)', transition: { duration: ambient.reveal, ease: EASE.patrika } },
  };
}

/* ───────────────────────── Drifting petals ───────────────────────── */
/** Tiny deterministic PRNG so petals look random but are stable between renders. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Pure layout for `count` petals: start column, size, timing, sway, spin and colour slot. */
export function buildPetals(count, paletteSize, seed = 1729) {
  const rand = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    const duration = 11 + rand() * 9; // 11–20s per fall: calm, never busy
    return {
      id: i,
      left: `${4 + ((i + rand() * 0.8) / Math.max(count, 1)) * 90}%`,
      size: 10 + rand() * 10,
      duration,
      delay: (i / Math.max(count, 1)) * duration + rand() * 2,
      sway: 18 + rand() * 26,
      spin: (rand() > 0.5 ? 1 : -1) * (160 + rand() * 200),
      colorIndex: i % paletteSize,
      opacity: 0.7 + rand() * 0.25,
    };
  });
}

// Their fall, sway and spin: CSS keyframes in index.css (.pk-petal), compositor-only.

/* ─────────────────────── Loader & backdrop ─────────────────────── */
export const loaderVariants = {
  visible: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: DURATION.loaderExit, ease: EASE.soft } },
};

/** Cross-fade for the blurred artwork behind the frame (opacity only). */
export const backdropFade = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: DURATION.pageTurn, ease: EASE.soft },
};
