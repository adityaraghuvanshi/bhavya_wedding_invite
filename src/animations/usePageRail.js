import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { DURATION, EASE } from './motionConfig';

/**
 * The page turn, run by the browser's compositor.
 *
 * The deck keeps the pages either side of the current one already built (see PatrikaDeck),
 * so turning a page never has to create anything: it only moves layers the graphics chip
 * already holds. Each page's place is a pure function of how far it is from the deck's
 * position `pos` (a page number, fractional while a finger drags):
 *
 *   d = page − pos  ≥ 0  the page lies to the right, on top: it slides in over the others
 *   d < 0              the page lies underneath: shifted a little left, slightly smaller,
 *                      and dimmed by its scrim, like a stacked card being covered
 *
 * A turn animates every built page from where it is now to where it belongs at the new
 * position, with the Web Animations API on `transform` and `opacity` only: those run on
 * the compositor, so the turn stays smooth even while the phone is busy doing other work
 * (setting up the page after next, decoding a picture, running React).
 *
 * Reduced motion ('none'): no movement, the pages cross-fade.
 */
const UNDER_SHIFT_PCT = 30;
const cssEase = (curve) => `cubic-bezier(${curve.join(', ')})`;

/** Pure: where a page `d` pages away from the deck's position is drawn. */
export function railStyle(d, level) {
  if (level === 'none') return { transform: 'none', opacity: String(Math.max(0, 1 - Math.abs(d))), dim: '0' };
  if (d >= 0) return { transform: `translateX(${(Math.min(d, 1) * 100).toFixed(3)}%) scale(1)`, opacity: '1', dim: '0' };
  const t = Math.min(-d, 1);
  const lite = level === 'lite';
  const scale = 1 - t * (lite ? 0 : 0.05);
  return {
    transform: `translateX(${(-t * UNDER_SHIFT_PCT).toFixed(3)}%) scale(${scale.toFixed(4)})`,
    opacity: '1',
    dim: (t * (lite ? 0.15 : 0.45)).toFixed(3),
  };
}

const turnTiming = (level, kind) => {
  if (level === 'none') return { duration: DURATION.fade * 1000, easing: 'linear' };
  if (kind === 'cancel') return { duration: 320, easing: cssEase(EASE.patrika) };
  return { duration: (level === 'lite' ? DURATION.pageTurnLite : DURATION.pageTurn) * 1000, easing: cssEase(EASE.patrika) };
};

const onIdle = (fn) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));

/** Pauses in frame delivery during the first few turns, so a struggling phone is noticed. */
const PROBE_TURNS = 3;

/**
 * @param {object} options
 * @param {number} options.index         the page shown first
 * @param {'full'|'lite'|'none'} options.level
 * @param {React.RefObject} options.rootRef  gets data-turning while a turn runs
 * @param {(index: number) => void} options.onSettled  a turn has finished
 * @param {(gaps: number[]) => void} [options.onTurnFrames]  frame gaps seen during a turn
 */
export function usePageRail({ index, level, rootRef, onSettled, onTurnFrames }) {
  const nodes = useRef(new Map()); // page number → { page, scrim }
  const refFns = useRef(new Map());
  const pos = useRef(index); //    where the pages are drawn now (or are heading)
  const target = useRef(index); // the page the deck is on, or turning to
  const running = useRef([]);
  const token = useRef(0);
  const probed = useRef(0);
  const pendingTurn = useRef(0);
  const warming = useRef(new Set()); // pages being drawn invisibly in place (see warm)
  const latest = useRef({ level, onSettled, onTurnFrames });
  useLayoutEffect(() => {
    latest.current = { level, onSettled, onTurnFrames };
  });

  const placeOne = useCallback((i, node, at) => {
    const style = railStyle(i - at, latest.current.level);
    node.page.style.transform = style.transform;
    node.page.style.opacity = style.opacity;
    node.page.style.zIndex = String(i + 1);
    if (node.scrim) node.scrim.style.opacity = style.dim;
  }, []);

  /** Freezes a running turn exactly where it is (so a new one carries on from there). */
  const stop = useCallback(() => {
    token.current += 1;
    for (const animation of running.current) {
      try {
        animation.commitStyles();
      } catch {
        /* element gone: nothing to keep */
      }
      animation.cancel();
    }
    running.current = [];
    delete rootRef.current?.dataset.turning;
  }, [rootRef]);

  /** Places every page for a deck position, at once (a finger drag, or no animation). */
  const place = useCallback(
    (at) => {
      if (running.current.length) stop();
      pos.current = at;
      nodes.current.forEach((node, i) => placeOne(i, node, at));
    },
    [placeOne, stop],
  );

  const animateTo = useCallback(
    (to, kind = 'turn') => {
      target.current = to;
      if (running.current.length) stop();
      // A page caught mid-warm goes back to its place before anything moves.
      warming.current.forEach((i) => {
        const node = nodes.current.get(i);
        if (node) placeOne(i, node, pos.current);
      });
      warming.current.clear();
      const { level: lvl } = latest.current;
      const timing = { ...turnTiming(lvl, kind), fill: 'none' };
      const animations = [];
      nodes.current.forEach((node, i) => {
        const end = railStyle(i - to, lvl);
        const fromT = node.page.style.transform;
        const fromO = node.page.style.opacity || '1';
        // Opacity only when it changes (the reduced-motion fade): animating a whole page's
        // opacity, even 1 → 1, makes the graphics chip redraw the page off-screen every frame.
        const frames = [{}, {}];
        if (fromT !== end.transform) [frames[0].transform, frames[1].transform] = [fromT, end.transform];
        if (fromO !== end.opacity) [frames[0].opacity, frames[1].opacity] = [fromO, end.opacity];
        if (Object.keys(frames[0]).length) animations.push(node.page.animate(frames, timing));
        if (node.scrim) {
          const fromDim = node.scrim.style.opacity || '0';
          if (fromDim !== end.dim) animations.push(node.scrim.animate([{ opacity: fromDim }, { opacity: end.dim }], timing));
        }
        // The resting place is written straight away; the animation plays over it.
        placeOne(i, node, to);
      });
      pos.current = to;
      if (!animations.length) {
        latest.current.onSettled?.(to);
        return;
      }

      running.current = animations;
      const mine = ++token.current;
      if (rootRef.current) rootRef.current.dataset.turning = '';

      // Watch the frame rate during the first few turns (see useDevicePerf).
      let raf = 0;
      const gaps = [];
      if (kind === 'turn' && probed.current < PROBE_TURNS && latest.current.onTurnFrames) {
        probed.current += 1;
        let last = performance.now();
        const tick = (now) => {
          gaps.push(now - last);
          last = now;
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }

      Promise.all(animations.map((a) => a.finished)).then(
        () => {
          cancelAnimationFrame(raf);
          if (mine !== token.current) return;
          running.current = [];
          delete rootRef.current?.dataset.turning;
          if (gaps.length > 4 && !document.hidden) latest.current.onTurnFrames?.(gaps.slice(1));
          latest.current.onSettled?.(to);
        },
        () => cancelAnimationFrame(raf), // interrupted by a newer turn or a drag
      );
    },
    [placeOne, rootRef, stop],
  );

  /** Draws page `i` in place at 1% opacity for two frames, then puts it back. */
  const warm = useCallback(
    (i, node) => {
      if (i === target.current || running.current.length || (rootRef.current && 'turning' in rootRef.current.dataset)) return;
      if (nodes.current.get(i) !== node) return;
      node.page.style.transform = 'none';
      node.page.style.opacity = '0.01';
      warming.current.add(i);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!warming.current.delete(i)) return; // a turn has already put it back
          if (nodes.current.get(i) === node) placeOne(i, node, pos.current);
        }),
      );
    },
    [placeOne, rootRef],
  );

  /** Ref for page `i`'s element (and its scrim): new pages are put in place as they appear. */
  const pageRef = useCallback(
    (i) => {
      let fn = refFns.current.get(i);
      if (!fn) {
        fn = (el) => {
          if (el) {
            const node = { page: el, scrim: el.querySelector(':scope > .pk-page__scrim') };
            nodes.current.set(i, node);
            placeOne(i, node, pos.current);
            // A page built ahead is drawn once, invisibly, while the phone is idle: the browser
            // decodes and uploads its pictures then, not in the middle of the slide.
            onIdle(() => warm(i, node));
          } else {
            nodes.current.delete(i);
          }
        };
        refFns.current.set(i, fn);
      }
      return fn;
    },
    [placeOne, warm],
  );

  /** Turn to page `to` now: called from inside the tap or key press (see usePatrikaNavigation),
   * before React does any work, so the pages start moving at once. */
  const turnTo = useCallback(
    (to, { instant = false } = {}) => {
      if (instant) {
        target.current = to;
        place(to);
        latest.current.onSettled?.(to);
      } else if (to !== target.current) {
        // The arriving page is drawn once, invisibly and in place, in the two frames before it
        // moves (pictures decoded, layers drawn): the slide then never stalls on its first frames.
        const node = nodes.current.get(to);
        target.current = to;
        const mine = ++pendingTurn.current;
        // (Not after a drag: the page is already on screen under the finger.)
        const dragged = pos.current !== Math.round(pos.current) || (rootRef.current && 'turning' in rootRef.current.dataset);
        if (!node || dragged || latest.current.level === 'none' || running.current.length) {
          animateTo(to);
          return;
        }
        node.page.style.transform = 'none';
        node.page.style.opacity = '0.01';
        warming.current.add(to);
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            warming.current.delete(to);
            if (mine !== pendingTurn.current) return;
            placeOne(to, node, pos.current);
            animateTo(to);
          }),
        );
      }
    },
    [animateTo, place, placeOne, rootRef],
  );

  // First render: put the pages in place. (Every later turn arrives through turnTo.)
  const initial = useRef(index);
  useLayoutEffect(() => {
    place(initial.current);
  }, [place]);

  // Motion level changed (reduced motion switched on, or a slow phone detected): re-place.
  useLayoutEffect(() => {
    if (!running.current.length) place(pos.current);
  }, [level, place]);

  useEffect(() => () => stop(), [stop]);

  /** Swipe support: follow the finger, then turn (or spring back) on release. */
  // While a finger drags, the frame is marked as turning too: the tilt and the pages'
  // ornaments hold still, so following the finger is all the phone has to do.
  const drag = useCallback(
    (dx, width) => {
      if (latest.current.level === 'none') return;
      pendingTurn.current += 1; // a finger on the pages overrides a turn still waiting to start
      place(target.current - dx / Math.max(width, 1));
      if (rootRef.current) rootRef.current.dataset.turning = '';
    },
    [place, rootRef],
  );
  const release = useCallback(
    (committed) => {
      // A committed swipe has already turned (from where the finger left the pages).
      if (committed) return;
      if (pos.current !== target.current) animateTo(target.current, 'cancel');
      else delete rootRef.current?.dataset.turning;
    },
    [animateTo, rootRef],
  );

  return { pageRef, turnTo, drag, release };
}
