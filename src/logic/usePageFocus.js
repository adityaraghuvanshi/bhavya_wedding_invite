import { useEffect, useRef } from 'react';

/**
 * Keeps keyboard and screen-reader users oriented after a page turn.
 * If focus was on something inside the page that is leaving (e.g. the "Open Patrika"
 * button) or has fallen back to <body>, it moves to the new page's heading.
 * Focus on persistent controls (Next/Previous, dots, music) is left alone.
 *
 * Pages mark themselves with data-page-active="true|false"; headings with data-page-heading.
 */
const FOCUS_DELAY_MS = 60;

export function usePageFocus(containerRef, index) {
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return undefined;
    }
    const timer = setTimeout(() => {
      const container = containerRef.current;
      if (!container) return;
      const active = document.activeElement;
      const focusLost = !active || active === document.body || !active.isConnected;
      const onLeavingPage = active?.closest?.('[data-page-active="false"]');
      if (!focusLost && !onLeavingPage) return;
      const heading = container.querySelector('[data-page-active="true"] [data-page-heading]');
      heading?.focus({ preventScroll: true });
    }, FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [containerRef, index]);
}
