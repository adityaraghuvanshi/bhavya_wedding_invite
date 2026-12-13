import { DURATION, EASE } from './motionConfig';

/**
 * Right-to-left patrika turn, driven by AnimatePresence `custom={direction}`.
 *
 *  Forward (direction 1): the next page slides in from the right OVER the current one,
 *  which eases a little to the left and recedes, like a stacked card being covered.
 *  Back (direction -1): the current page slides away to the right, revealing the
 *  previous page underneath as it settles back into place.
 *
 * 'none' (reduced motion) is a plain cross-fade: no movement at all.
 */
const UNDER_OFFSET = '-30%';

export function getPageTurnVariants(level) {
  if (level === 'none') {
    const transition = { duration: DURATION.fade, ease: 'linear' };
    return {
      enter: { opacity: 0 },
      center: { opacity: 1, transition },
      exit: { opacity: 0, transition },
    };
  }

  const lite = level === 'lite';
  const transition = { duration: lite ? DURATION.pageTurnLite : DURATION.pageTurn, ease: EASE.patrika };
  const under = { x: UNDER_OFFSET, scale: lite ? 1 : 0.95, opacity: lite ? 0.85 : 0.55, zIndex: 0 };
  const onTop = { x: '100%', scale: 1, opacity: 1, zIndex: 2 };

  return {
    enter: (direction) => (direction >= 0 ? onTop : under),
    center: { x: 0, scale: 1, opacity: 1, transition },
    exit: (direction) => ({ ...(direction >= 0 ? under : onTop), transition }),
  };
}

/** Transition the drag offset uses to hand over to the page turn once a swipe commits. */
export function getDragCommitTransition(level) {
  return { duration: level === 'lite' ? DURATION.pageTurnLite : DURATION.pageTurn, ease: EASE.patrika };
}
