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
      page: {
        enter: { opacity: 0 },
        center: { opacity: 1, transition },
        exit: { opacity: 0, transition },
      },
      scrim: { enter: { opacity: 0 }, center: { opacity: 0 }, exit: { opacity: 0 } },
    };
  }

  // Only `transform` (as one string) and `opacity` are animated: motion hands those to the
  // browser's compositor, so the turn stays smooth even while the new page is being set up.
  // The page underneath is not faded (that would make the browser re-composite the whole
  // page every frame); a plain dark scrim over it fades in instead.
  const lite = level === 'lite';
  const transition = { duration: lite ? DURATION.pageTurnLite : DURATION.pageTurn, ease: EASE.patrika };
  const under = { transform: `translateX(${UNDER_OFFSET}) scale(${lite ? 1 : 0.95})`, zIndex: 0 };
  const onTop = { transform: 'translateX(100%) scale(1)', zIndex: 2 };
  const dim = lite ? 0.15 : 0.45;

  return {
    page: {
      enter: (direction) => (direction >= 0 ? onTop : under),
      center: { transform: 'translateX(0%) scale(1)', transition },
      exit: (direction) => ({ ...(direction >= 0 ? under : onTop), transition }),
    },
    scrim: {
      enter: (direction) => ({ opacity: direction >= 0 ? 0 : dim }),
      center: { opacity: 0, transition },
      exit: (direction) => ({ opacity: direction >= 0 ? dim : 0, transition }),
    },
  };
}

/** Transition the drag offset uses to hand over to the page turn once a swipe commits. */
export function getDragCommitTransition(level) {
  return { duration: level === 'lite' ? DURATION.pageTurnLite : DURATION.pageTurn, ease: EASE.patrika };
}
