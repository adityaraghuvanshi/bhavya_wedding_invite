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
export const FIT = { min: 0.86, passes: 4, tolerance: 0.995 };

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
      const widthRatio = content.clientWidth / Math.max(content.scrollWidth, 1);
      return Math.min(heightRatio, widthRatio);
    };

    const fit = () => {
      if (cancelled) return;
      let factor = 1;
      zone.style.setProperty('--pk-fit', '1');
      for (let pass = 0; pass < FIT.passes; pass += 1) {
        const r = ratio();
        if (r >= FIT.tolerance) break;
        factor = Math.max(FIT.min, factor * r);
        zone.style.setProperty('--pk-fit', factor.toFixed(3));
        if (factor === FIT.min) break;
      }
      zone.dataset.fit = ratio() < FIT.tolerance ? 'scroll' : factor < 1 ? 'shrunk' : 'natural';
    };

    fit();
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    });
    observer.observe(zone);
    document.fonts?.ready.then(fit);

    return () => {
      cancelled = true;
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [zoneRef, contentRef]);
}
