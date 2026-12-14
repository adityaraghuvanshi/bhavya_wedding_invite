import { startTransition, useCallback, useEffect, useRef, useState } from 'react';

/**
 * Page index + direction for the right-to-left patrika.
 *   direction  1 → advancing (next page enters from the right)
 *   direction -1 → going back (previous page returns from the left)
 *
 * Inputs: the edge arrows (NextPageHint), swipe (useSwipeGesture),
 * keyboard (ArrowRight/PageDown = next, ArrowLeft/PageUp = previous, Home/End),
 * and the URL hash (#page-3) so any page can be deep-linked.
 *
 * Without a page in the link, the patrika opens on `fallbackIndex` (on wedding days, the
 * page of the occasion happening today; see eventTimeline.js). The hash this hook writes
 * itself as guests turn pages is remembered with the day it was written: reopened on a
 * later day (a tab the phone kept), it is ignored so the guest lands on that day's page.
 * A hash in a shared link (#page-4) is always honoured.
 *
 * Smoothness: a listener registered with `listen` (the deck's page rail) hears of every turn
 * at once, inside the tap or key press, and starts moving the pages; the state update that
 * re-renders the deck follows as a low-priority (transition) render, so it never holds up
 * the start of the turn.
 */
const HASH_PATTERN = /^#page-(\d+)$/;
const OWN_HASH_KEY = 'pk-own-hash';

function readOwnHash() {
  try {
    return JSON.parse(localStorage.getItem(OWN_HASH_KEY) ?? 'null');
  } catch {
    return null;
  }
}

function rememberOwnHash(hash, day) {
  try {
    localStorage.setItem(OWN_HASH_KEY, JSON.stringify({ hash, day }));
  } catch {
    /* storage unavailable: the hash is simply honoured next time */
  }
}

export const clampIndex = (value, pageCount) => Math.min(Math.max(value, 0), pageCount - 1);

function readIndexFromHash(pageCount) {
  if (typeof window === 'undefined') return null;
  const match = window.location.hash.match(HASH_PATTERN);
  return match ? clampIndex(Number(match[1]) - 1, pageCount) : null;
}

/** The page to open on: the link's page, unless it is our own hash from an earlier day. */
function readInitialIndex(pageCount, fallbackIndex, today) {
  const fromHash = readIndexFromHash(pageCount);
  if (fromHash === null) return clampIndex(fallbackIndex, pageCount);
  const own = readOwnHash();
  const stale = own && own.hash === window.location.hash && today && own.day !== today;
  return stale ? clampIndex(fallbackIndex, pageCount) : fromHash;
}

function isEditableTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function usePatrikaNavigation({ pageCount, labels = [], fallbackIndex = 0, today = '' }) {
  const [state, setState] = useState(() => ({ index: readInitialIndex(pageCount, fallbackIndex, today), direction: 0 }));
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

  const goTo = useCallback(
    (target) => {
      const next = clampIndex(target, pageCount);
      const from = wanted.current;
      if (next === from) return;
      wanted.current = next;
      listener.current?.(next);
      startTransition(() => setState({ index: next, direction: next > from ? 1 : -1 }));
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

  // Keep the URL hash in step (replaceState: page turns do not flood browser history).
  useEffect(() => {
    const url = new URL(window.location.href);
    url.hash = index === 0 ? '' : `page-${index + 1}`;
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
    if (url.hash) rememberOwnHash(url.hash, today);
  }, [index, today]);

  // Follow manual hash edits / in-page links like <a href="#page-4">; other hashes
  // are not page links and are ignored.
  useEffect(() => {
    const onHashChange = () => {
      const fromHash = readIndexFromHash(pageCount);
      if (fromHash !== null) goTo(fromHash);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [goTo, pageCount]);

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
