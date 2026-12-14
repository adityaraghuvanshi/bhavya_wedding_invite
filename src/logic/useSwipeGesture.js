import { useCallback, useRef } from 'react';

/**
 * Pointer-based horizontal swipe detection (touch, pen and mouse).
 *
 *   drag right → left  ⇒ next page   (the patrika advances right-to-left)
 *   drag left → right  ⇒ previous page
 *
 * Vertical movement is left to the browser (touch-action: pan-y pinch-zoom on the surface),
 * and a drag never triggers the click of a button it started on.
 */
export const SWIPE = {
  slopPx: 10, //            movement before we decide the gesture's axis
  distanceRatio: 0.18, //   commit after dragging 18% of the page width…
  minDistancePx: 48,
  flickVelocity: 0.45, //   …or after a quick flick (px per ms)
  flickMinPx: 20,
  edgeResistance: 0.28, //  rubber-band factor past the first / last page
};

/** Pure decision: returns 'next', 'prev' or null. */
export function resolveSwipe({ dx, velocityX, width }) {
  const threshold = Math.max(SWIPE.minDistancePx, width * SWIPE.distanceRatio);
  const flicked = Math.abs(velocityX) >= SWIPE.flickVelocity && Math.abs(dx) >= SWIPE.flickMinPx;
  if (dx <= -threshold || (flicked && velocityX < 0)) return 'next';
  if (dx >= threshold || (flicked && velocityX > 0)) return 'prev';
  return null;
}

/**
 * @param {object} options
 * @param {boolean} options.canNext / canPrev  boundaries (adds rubber-band resistance)
 * @param {() => void} options.onNext / onPrev  navigation callbacks
 * @param {(dx: number, width: number) => void} [options.onDragMove]  live offset (and the page width) for drag-follow visuals
 * @param {(committed: boolean) => void} [options.onDragEnd]  gesture finished; true if it turned the page
 */
export function useSwipeGesture({ canNext, canPrev, onNext, onPrev, onDragMove, onDragEnd }) {
  const gesture = useRef(null);
  const suppressClick = useRef(false);

  const reset = useCallback(
    (wasHorizontal, committed = false) => {
      gesture.current = null;
      if (wasHorizontal) onDragEnd?.(committed);
    },
    [onDragEnd],
  );

  const onPointerDown = useCallback((event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    suppressClick.current = false;
    const now = event.timeStamp;
    gesture.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastT: now,
      velocityX: 0,
      axis: null,
      width: event.currentTarget.getBoundingClientRect().width || 1,
    };
  }, []);

  const onPointerMove = useCallback(
    (event) => {
      const g = gesture.current;
      if (!g || g.id !== event.pointerId) return;
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;

      if (!g.axis) {
        if (Math.hypot(dx, dy) < SWIPE.slopPx) return;
        g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (g.axis === 'x') event.currentTarget.setPointerCapture?.(event.pointerId);
      }
      if (g.axis !== 'x') return;

      const dt = Math.max(event.timeStamp - g.lastT, 1);
      g.velocityX = (event.clientX - g.lastX) / dt;
      g.lastX = event.clientX;
      g.lastT = event.timeStamp;

      const pastEdge = (dx < 0 && !canNext) || (dx > 0 && !canPrev);
      onDragMove?.(pastEdge ? dx * SWIPE.edgeResistance : dx, g.width);
    },
    [canNext, canPrev, onDragMove],
  );

  const onPointerUp = useCallback(
    (event) => {
      const g = gesture.current;
      if (!g || g.id !== event.pointerId) return;
      const horizontal = g.axis === 'x';
      let committed = false;
      if (horizontal) {
        suppressClick.current = true;
        // A pause before release cancels a flick.
        const velocityX = event.timeStamp - g.lastT > 80 ? 0 : g.velocityX;
        const decision = resolveSwipe({ dx: event.clientX - g.startX, velocityX, width: g.width });
        if (decision === 'next' && canNext) {
          committed = true;
          onNext();
        } else if (decision === 'prev' && canPrev) {
          committed = true;
          onPrev();
        }
      }
      reset(horizontal, committed);
    },
    [canNext, canPrev, onNext, onPrev, reset],
  );

  const onPointerCancel = useCallback(
    (event) => {
      const g = gesture.current;
      if (!g || g.id !== event.pointerId) return;
      reset(g.axis === 'x');
    },
    [reset],
  );

  const onClickCapture = useCallback((event) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }, []);

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture };
}
