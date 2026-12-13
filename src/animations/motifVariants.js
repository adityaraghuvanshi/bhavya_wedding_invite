import { DURATION, EASE } from './motionConfig';

/* ───────────────────────────── Diya ───────────────────────────── */
// Flame flickers with scale + opacity only; transform-origin sits at the wick.
export const diyaFlameVariants = {
  still: { scaleX: 1, scaleY: 1, opacity: 1 },
  flicker: {
    scaleX: [1, 0.93, 1.04, 0.97, 1],
    scaleY: [1, 1.12, 0.95, 1.07, 1],
    opacity: [1, 0.88, 1, 0.93, 1],
    transition: { duration: 1.9, repeat: Infinity, ease: 'easeInOut' },
  },
};

export const diyaGlowVariants = {
  still: { opacity: 0.7, scale: 1 },
  flicker: {
    opacity: [0.55, 0.85, 0.62, 0.8, 0.55],
    scale: [1, 1.08, 1.02, 1.06, 1],
    transition: { duration: 2.7, repeat: Infinity, ease: 'easeInOut' },
  },
};

/* ───────────────────────── Text reveal ───────────────────────── */
export function getTextRevealContainer(ambient) {
  return {
    hidden: {},
    visible: { transition: { staggerChildren: ambient.textStagger, delayChildren: ambient.textStagger ? 0.18 : 0 } },
  };
}

export function getTextRevealItem(ambient) {
  return {
    hidden: { opacity: 0, y: ambient.textRise },
    visible: { opacity: 1, y: 0, transition: { duration: ambient.reveal, ease: EASE.patrika } },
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

/** Outer wrapper: falls the full height of the frame (its own height = frame height). */
export function getPetalFall(petal) {
  return {
    initial: { y: '0%' },
    animate: {
      y: ['0%', '112%'],
      transition: { duration: petal.duration, delay: petal.delay, repeat: Infinity, ease: 'linear' },
    },
  };
}

/** Inner petal: sways side to side and spins gently while falling. */
export function getPetalSway(petal) {
  return {
    animate: {
      x: [0, petal.sway, -petal.sway * 0.6, 0],
      rotate: [0, petal.spin * 0.5, petal.spin],
      transition: {
        x: { duration: petal.duration / 3, delay: petal.delay, repeat: Infinity, ease: 'easeInOut' },
        rotate: { duration: petal.duration, delay: petal.delay, repeat: Infinity, ease: 'linear' },
      },
    },
  };
}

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
