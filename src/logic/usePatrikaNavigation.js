import { useCallback, useEffect, useState } from 'react';

/**
 * Page index + direction for the right-to-left patrika.
 *   direction  1 → advancing (next page enters from the right)
 *   direction -1 → going back (previous page returns from the left)
 *
 * Inputs: buttons/dots (goTo/goNext/goPrev), swipe (useSwipeGesture),
 * keyboard (ArrowRight/PageDown = next, ArrowLeft/PageUp = previous, Home/End),
 * and the URL hash (#page-3) so any page can be deep-linked.
 */
const HASH_PATTERN = /^#page-(\d+)$/;

export const clampIndex = (value, pageCount) => Math.min(Math.max(value, 0), pageCount - 1);

function readIndexFromHash(pageCount) {
  if (typeof window === 'undefined') return 0;
  const match = window.location.hash.match(HASH_PATTERN);
  return match ? clampIndex(Number(match[1]) - 1, pageCount) : 0;
}

function isEditableTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

export function usePatrikaNavigation({ pageCount, labels = [] }) {
  const [state, setState] = useState(() => ({ index: readIndexFromHash(pageCount), direction: 0 }));
  const { index, direction } = state;

  const goTo = useCallback(
    (target) => {
      setState((prev) => {
        const next = clampIndex(target, pageCount);
        if (next === prev.index) return prev;
        return { index: next, direction: next > prev.index ? 1 : -1 };
      });
    },
    [pageCount],
  );

  const step = useCallback(
    (delta) => {
      setState((prev) => {
        const next = clampIndex(prev.index + delta, pageCount);
        if (next === prev.index) return prev;
        return { index: next, direction: delta > 0 ? 1 : -1 };
      });
    },
    [pageCount],
  );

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
  }, [index]);

  // Follow manual hash edits / in-page links like <a href="#page-4">; other hashes
  // (e.g. the skip link's #patrika-nav) are not page links and are ignored.
  useEffect(() => {
    const onHashChange = () => {
      if (HASH_PATTERN.test(window.location.hash)) goTo(readIndexFromHash(pageCount));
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
    announcement: `Page ${index + 1} of ${pageCount}${label ? `: ${label}` : ''}`,
  };
}
