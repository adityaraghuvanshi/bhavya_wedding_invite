import { startTransition, useCallback, useEffect, useRef, useState } from 'react';

/**
 * Page index + direction for the right-to-left patrika.
 *   direction  1 → advancing (next page enters from the right)
 *   direction -1 → going back (previous page returns from the left)
 *
 * Inputs: the edge arrows (NextPageHint), swipe (useSwipeGesture) and the keyboard
 * (ArrowRight/PageDown = next, ArrowLeft/PageUp = previous, Home/End).
 *
 * The patrika always opens on the welcome page: on every visit, every refresh, and when a
 * guest comes back to it (the browser's Back button, or a tab the phone kept in memory).
 * The page number is never put in the address, so a refreshed or shared link opens on the
 * welcome page too; an old link with #page-4 in it is tidied away.
 *
 * Smoothness: a listener registered with `listen` (the deck's page rail) hears of every turn
 * at once, inside the tap or key press, and starts moving the pages; the state update that
 * re-renders the deck follows once the page has landed (TURN_COMMIT_DELAY_MS), so React
 * never competes with a page in motion.
 */
/** Just past the longest page turn (animations/motionConfig DURATION.pageTurn: 0.62 s). */
const TURN_COMMIT_DELAY_MS = 640;
const OLD_HASH_KEY = 'pk-own-hash'; // written by earlier versions; no longer used

export const clampIndex = (value, pageCount) => Math.min(Math.max(value, 0), pageCount - 1);

/** Removes a leftover #page-N from the address (from older links or versions). */
function clearPageHash() {
  if (typeof window === 'undefined' || !/^#page-\d+$/.test(window.location.hash)) return;
  const url = new URL(window.location.href);
  url.hash = '';
  window.history.replaceState(window.history.state, '', url);
}

function isEditableTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function usePatrikaNavigation({ pageCount, labels = [] }) {
  const [state, setState] = useState({ index: 0, direction: 0 });
  const { index, direction } = state;
  // The page last asked for (ahead of `index` while its render is still pending).
  const wanted = useRef(state.index);
  const listener = useRef(null);
  const listen = useCallback((fn) => {
    listener.current = fn;
    return () => {
      if (listener.current === fn) listener.current = null;
    };
  }, []);

  // The re-render that follows a turn (the arriving page's words, lights, focus, the
  // announcement) waits until the page has landed: React never works while a page moves,
  // so the slide itself stays perfectly smooth even on slow phones. Several quick turns
  // commit once, for the page the guest ends on.
  const commit = useRef(0);
  const committed = useRef(state.index);
  useEffect(() => {
    committed.current = index;
  }, [index]);
  useEffect(() => () => clearTimeout(commit.current), []);
  const goTo = useCallback(
    (target) => {
      const next = clampIndex(target, pageCount);
      if (next === wanted.current) return;
      wanted.current = next;
      listener.current?.(next);
      clearTimeout(commit.current);
      const land = () => {
        const landed = wanted.current;
        startTransition(() => setState((prev) => (prev.index === landed ? prev : { index: landed, direction: landed > prev.index ? 1 : -1 })));
      };
      // A jump of more than one page (quick taps, Home / End) may need pages that are not
      // built yet: those render at once.
      if (Math.abs(next - committed.current) > 1) land();
      else commit.current = setTimeout(land, TURN_COMMIT_DELAY_MS);
    },
    [pageCount],
  );

  const step = useCallback((delta) => goTo(wanted.current + delta), [goTo]);

  const goNext = useCallback(() => step(1), [step]);
  const goPrev = useCallback(() => step(-1), [step]);

  // Keyboard navigation (ignored while typing or with modifier keys held).
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (isEditableTarget(event.target)) return;
      const actions = {
        ArrowRight: goNext,
        PageDown: goNext,
        ArrowLeft: goPrev,
        PageUp: goPrev,
        Home: () => goTo(0),
        End: () => goTo(pageCount - 1),
      };
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, goTo, pageCount]);

  // Opening: a clean address, and no trace of older versions' saved page.
  useEffect(() => {
    clearPageHash();
    try {
      localStorage.removeItem(OLD_HASH_KEY);
    } catch {
      /* storage unavailable: nothing to tidy */
    }
  }, []);

  // Coming back to the patrika (the Back button, or a tab the browser kept in memory): it
  // is shown afresh from the welcome page, at once, without a page turn.
  useEffect(() => {
    const onPageShow = (event) => {
      if (!event.persisted || wanted.current === 0) return;
      clearTimeout(commit.current);
      wanted.current = 0;
      listener.current?.(0, { instant: true });
      setState({ index: 0, direction: 0 });
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);

  const label = labels[index] ?? '';
  return {
    index,
    direction,
    pageCount,
    isFirst: index === 0,
    isLast: index === pageCount - 1,
    goTo,
    goNext,
    goPrev,
    listen,
    announcement: `Page ${index + 1} of ${pageCount}${label ? `: ${label}` : ''}`,
  };
}
