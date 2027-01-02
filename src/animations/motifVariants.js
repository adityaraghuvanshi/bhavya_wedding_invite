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
