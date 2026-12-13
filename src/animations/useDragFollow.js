import { useCallback } from 'react';
import { animate, useMotionValue } from 'motion/react';
import { SPRING } from './motionConfig';
import { getDragCommitTransition } from './pageTurnVariants';

/**
 * Lets the patrika track the guest's finger during a swipe (transform only).
 * On release it springs back if the swipe was cancelled, or hands over smoothly to
 * the page turn (same duration and easing) if it committed.
 */
export function useDragFollow(level, enabled) {
  const x = useMotionValue(0);

  const follow = useCallback((dx) => {
    if (enabled) x.set(dx);
  }, [enabled, x]);

  const release = useCallback(
    (committed) => {
      if (x.get() === 0) return;
      animate(x, 0, committed ? getDragCommitTransition(level) : SPRING.dragCancel);
    },
    [level, x],
  );

  return { x, follow, release };
}
