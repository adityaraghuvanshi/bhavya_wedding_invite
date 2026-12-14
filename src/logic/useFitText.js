import { useLayoutEffect } from 'react';

/**
 * Keeps a page's copy inside its text zone on every screen.
 *
 * If the content is taller or wider than the zone, the whole block (text, diyas, spacing)
 * is scaled down through the `--pk-fit` custom property, never below FIT.min so it stays
 * legible. If it still does not fit at that size, the zone becomes scrollable
 * (data-fit="scroll") instead of spilling over the artwork or the controls.
 * Re-runs when the zone resizes (rotation, toolbars) and when web fonts finish loading.
 */
export const FIT = { min: 0.86, passes: 3, tolerance: 0.995 };

/**
 * Remembered fits: the same page on the same screen fits the same way, so turning back to a
 * page costs no measuring at all. Measuring forces the browser to lay out the whole page,
 * which is the most expensive thing that can happen while a page is turning.
 */
const fitCache = new Map();
const MAX_CACHE = 64;

export function useFitText(zoneRef, contentRef) {
  useLayoutEffect(() => {
    const zone = zoneRef.current;
    const content = contentRef.current;
    if (!zone || !content) return undefined;
    let raf = 0;
    let cancelled = false;

    const ratio = () => {
      const cs = getComputedStyle(zone);
      const availH = zone.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const heightRatio = availH / Math.max(content.offsetHeight, 1);
      // A couple of pixels of decorative overflow (a diya's glow) is not text that spills.
      const widthRatio = content.clientWidth / Math.max(content.scrollWidth - 2, 1);
      return Math.min(heightRatio, widthRatio);
    };

    const apply = (factor, state) => {
      const value = factor.toFixed(3);
      // Only write when it changes: every write restyles all of the page's text.
      if (zone.style.getPropertyValue('--pk-fit') !== value) zone.style.setProperty('--pk-fit', value);
      zone.dataset.fit = state;
    };

    const fit = () => {
      if (cancelled) return;
      const fontsLoaded = !document.fonts || document.fonts.status === 'loaded';
      // Same screen, same zone, same words: same fit (all readable without a layout).
      const { top, left, width, height } = zone.style;
      const key = `${window.innerWidth}x${window.innerHeight}|${top}|${left}|${width}|${height}|${content.textContent}`;
      const cached = fontsLoaded ? fitCache.get(key) : undefined;
      if (cached) {
        apply(cached.factor, cached.state);
        return;
      }

      // Everything in the zone scales with --pk-fit, so one measurement at full size gives
      // the factor directly; a second (rarely a third) only confirms or corrects it.
      apply(1, 'natural');
      let factor = 1;
      let r = ratio();
      for (let pass = 0; pass < FIT.passes && r < FIT.tolerance && factor > FIT.min; pass += 1) {
        factor = Math.max(FIT.min, factor * r * 0.995);
        apply(factor, 'shrunk');
        r = ratio();
      }
      const state = r < FIT.tolerance ? 'scroll' : factor < 1 ? 'shrunk' : 'natural';
      zone.dataset.fit = state;
      if (fontsLoaded) {
        if (fitCache.size >= MAX_CACHE) fitCache.delete(fitCache.keys().next().value);
        fitCache.set(key, { factor, state });
      }
    };

    fit();
    let first = true;
    // Re-fit when the zone changes size (rotation, toolbars) or the copy does (e.g. a live
    // "Now" tag appearing on a wedding day).
    const observer = new ResizeObserver(() => {
      // The observer reports once on start: that size was just fitted.
      if (first) {
        first = false;
        return;
      }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    });
    observer.observe(zone);
    observer.observe(content);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(fit);

    return () => {
      cancelled = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [zoneRef, contentRef]);
}
