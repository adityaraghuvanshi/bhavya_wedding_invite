import { useEffect } from 'react';

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/**
 * Mouse parallax for the 3D couple cut-outs: writes the pointer position over the frame
 * as --pk-tx / --pk-ty (-1 … 1) on the frame element, which CSS turns into a small tilt.
 * Desktop mice only (touch already swipes) and only at the 'full' motion level.
 * Writes CSS variables directly, so moving the mouse never re-renders React.
 */
export function useArtworkTilt(frameRef, enabled) {
  useEffect(() => {
    const el = frameRef.current;
    if (!el || !enabled || !window.matchMedia(FINE_POINTER_QUERY).matches) return undefined;

    let frame = 0;
    const set = (tx, ty) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.setProperty('--pk-tx', tx.toFixed(3));
        el.style.setProperty('--pk-ty', ty.toFixed(3));
      });
    };
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      set(clamp(((e.clientX - r.left) / r.width) * 2 - 1), clamp(((e.clientY - r.top) / r.height) * 2 - 1));
    };
    const onLeave = () => set(0, 0);

    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.style.removeProperty('--pk-tx');
      el.style.removeProperty('--pk-ty');
    };
  }, [frameRef, enabled]);
}
