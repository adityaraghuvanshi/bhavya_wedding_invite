import { useEffect } from 'react';

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/** Degrees of phone tilt (away from how it is held) that give the full 3D turn. */
const TILT_RANGE_DEG = 14;
/** How quickly "how the phone is held" re-centres (per reading): slow, so a tilt is felt. */
const RECENTRE = 0.015;
/** Easing towards the target each frame: smaller is smoother. */
const EASE = 0.08;

const clamp = (v) => Math.max(-1, Math.min(1, v));

/**
 * Parallax for the 3D cut-outs: a small 3D turn of every couple, peacock and lotus on the
 * page being looked at.
 *   desktop  follows the mouse over the page
 *   phones   follows the phone's own movement (motion sensors), relative to however the
 *            guest is holding it, eased every frame so the figures glide, never jitter.
 *            iPhones ask for motion access on the guest's first tap (e.g. on the page arrow).
 * Cheap enough to run every frame on a phone: it writes one `transform` straight onto the
 * few cut-outs of the current page (each its own GPU layer), so nothing is restyled or
 * repainted, and React never re-renders. It stands still while a finger drags or a page
 * turns: those have the phone's full attention, and the figures catch up when it lands.
 */
export function useArtworkTilt(frameRef, enabled) {
  useEffect(() => {
    const el = frameRef.current;
    if (!el || !enabled) return undefined;

    let frame = 0;
    const target = { x: 0, y: 0 };
    const shown = { x: 0, y: 0 };
    let pending = false;
    let lastPage = null;
    let lastTransform = '';
    const activePage = () => el.querySelector('[data-page-active="true"]');
    const write = () => {
      if ('turning' in el.dataset) {
        pending = true;
        return;
      }
      pending = false;
      const page = activePage();
      if (!page) return;
      // In steps of 0.1° (invisible): a hand's tiny tremors then mostly need no update at all.
      const transform = `rotateX(${(shown.y * -5).toFixed(1)}deg) rotateY(${(shown.x * 7).toFixed(1)}deg)`;
      if (page === lastPage && transform === lastTransform) return;
      lastPage = page;
      lastTransform = transform;
      for (const pop of page.querySelectorAll('.pk-pop')) pop.style.transform = transform;
    };
    const cleanup = [];

    if (window.matchMedia(FINE_POINTER_QUERY).matches) {
      const set = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          shown.x = target.x;
          shown.y = target.y;
          write();
        });
      };
      const onMove = (e) => {
        const r = el.getBoundingClientRect();
        target.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1);
        target.y = clamp(((e.clientY - r.top) / r.height) * 2 - 1);
        set();
      };
      const onLeave = () => {
        target.x = 0;
        target.y = 0;
        set();
      };
      el.dataset.tilt = 'mouse';
      el.addEventListener('pointermove', onMove);
      el.addEventListener('pointerleave', onLeave);
      cleanup.push(() => {
        el.removeEventListener('pointermove', onMove);
        el.removeEventListener('pointerleave', onLeave);
        delete el.dataset.tilt;
      });
    } else if ('DeviceOrientationEvent' in window) {
      el.dataset.tilt = 'sensor'; // CSS drops its own easing: this hook eases every frame
      let rest = null; // how the phone is being held: beta (front/back), gamma (left/right)

      const onOrientation = (e) => {
        if (e.beta == null || e.gamma == null) return;
        if (!rest) rest = { beta: e.beta, gamma: e.gamma };
        rest.beta += (e.beta - rest.beta) * RECENTRE;
        rest.gamma += (e.gamma - rest.gamma) * RECENTRE;
        let dx = (e.gamma - rest.gamma) / TILT_RANGE_DEG;
        let dy = (e.beta - rest.beta) / TILT_RANGE_DEG;
        // In landscape the phone's axes swap.
        const angle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
        if (angle === 90) [dx, dy] = [dy, -dx];
        else if (angle === -90 || angle === 270) [dx, dy] = [-dy, dx];
        target.x = clamp(dx);
        target.y = clamp(dy);
      };

      const tick = () => {
        const sx = (target.x - shown.x) * EASE;
        const sy = (target.y - shown.y) * EASE;
        if (Math.abs(sx) + Math.abs(sy) > 0.0005) {
          shown.x += sx;
          shown.y += sy;
          write();
        } else if (pending || activePage() !== lastPage) {
          write(); // after a turn, or on the page just turned to
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      window.addEventListener('deviceorientation', onOrientation);

      // iPhone / iPad: motion access must be asked for from a tap.
      const askPermission = () => {
        window.DeviceOrientationEvent.requestPermission?.().catch(() => {});
      };
      if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        window.addEventListener('click', askPermission, { once: true, capture: true });
      }

      // Pause the easing loop while the tab is hidden.
      const onVisibility = () => {
        cancelAnimationFrame(frame);
        if (!document.hidden) frame = requestAnimationFrame(tick);
      };
      document.addEventListener('visibilitychange', onVisibility);

      cleanup.push(() => {
        window.removeEventListener('deviceorientation', onOrientation);
        window.removeEventListener('click', askPermission, { capture: true });
        document.removeEventListener('visibilitychange', onVisibility);
        delete el.dataset.tilt;
      });
    }

    return () => {
      cancelAnimationFrame(frame);
      cleanup.forEach((fn) => fn());
      for (const pop of el.querySelectorAll('.pk-pop')) pop.style.removeProperty('transform');
    };
  }, [frameRef, enabled]);
}
