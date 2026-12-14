/**
 * Shared motion setup. The app renders <LazyMotion {...lazyMotionProps}> so only the
 * lightweight `domAnimation` feature bundle ships, loaded as its own file (code-split: it
 * arrives while the loader shows), and `strict` guarantees every animated element uses the
 * slim `m.*` components instead of the full `motion.*` ones.
 */
const loadFeatures = () => import('./motionFeatures').then((mod) => mod.default);
export const lazyMotionProps = { features: loadFeatures, strict: true };

/** `reducedMotion: 'user'` makes motion itself honour the OS "reduce motion" setting too. */
export const motionConfigProps = { reducedMotion: 'user' };

export const EASE = {
  patrika: [0.22, 1, 0.36, 1], // quick start, soft paper-like settle
  soft: [0.4, 0, 0.2, 1],
  inOut: [0.45, 0, 0.55, 1],
};

export const DURATION = {
  pageTurn: 0.62,
  pageTurnLite: 0.4,
  fade: 0.25,
  reveal: 0.6,
  revealLite: 0.45,
  revealNone: 0.2,
  loaderExit: 0.5,
};

export const SPRING = {
  dragCancel: { type: 'spring', stiffness: 420, damping: 38 },
};

/**
 * What each motion level (from logic/useDevicePerf) is allowed to run.
 * Only GPU-friendly properties are ever animated: transform (x / y / scale / rotate) and opacity.
 */
export const AMBIENT_BY_LEVEL = {
  full: { petals: 12, diyaFlicker: true, dragFollow: true, textStagger: 0.11, textRise: 14, reveal: DURATION.reveal },
  lite: { petals: 5, diyaFlicker: false, dragFollow: true, textStagger: 0.07, textRise: 8, reveal: DURATION.revealLite },
  none: { petals: 0, diyaFlicker: false, dragFollow: false, textStagger: 0, textRise: 0, reveal: DURATION.revealNone },
};

export const getAmbient = (level) => AMBIENT_BY_LEVEL[level] ?? AMBIENT_BY_LEVEL.full;
