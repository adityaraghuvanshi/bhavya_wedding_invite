import { useEffect, useMemo, useState } from 'react';
import { layout as L } from '../constants/theme';

/**
 * Fits the patrika to the guest's screen and decides where the controls go.
 *
 *  single  (portrait phones, tablets, desktop): one card in the artwork's exact aspect ratio,
 *          as large as the screen allows (inside notch / home-bar safe areas).
 *          · page navigation sits BELOW the card whenever there is room (tall phones,
 *            tablets, desktop), otherwise it floats over the card's bottom edge;
 *          · the music button sits ABOVE the card when there is room too.
 *  spread  (landscape phones, where a full-height card would be too narrow to read):
 *          artwork on the left at full height, the page's text in a panel on the right,
 *          with navigation and music along the bottom of that panel.
 */
const NAV_PILL_PX = L.controlSizePx + 10; // 44px buttons + pill padding & border
const NAV_BAND_PX = NAV_PILL_PX + 2 * L.controlGapPx;
const MUSIC_BAND_PX = L.controlSizePx + 2 * L.controlGapPx;
const DOT_PX = 24; // one page dot (1.5rem wide, full control height)
const PILL_CHROME_PX = 2 * L.controlSizePx + 12; // prev + next + pill padding & border
const COUNTER_PX = 64; // the compact "3 / 10" read-out
/** Width of the navigation pill: one dot per page, or the compact counter when that is too wide. */
const navPillWidth = (pageCount, compact) => PILL_CHROME_PX + (compact ? COUNTER_PX : pageCount * DOT_PX);
const MAX_SHRINK = 0.9; // the card may shrink up to 10% to move navigation off the artwork
const TYPE_ZONE_RATIO = 0.74; // portrait text zones are ~74% of the card width

const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

function readSafeAreaInsets() {
  if (typeof document === 'undefined' || !document.body) return { top: 0, right: 0, bottom: 0, left: 0 };
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;inset:0;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const insets = {
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
    left: parseFloat(cs.paddingLeft) || 0,
  };
  probe.remove();
  return insets;
}

function readViewport() {
  if (typeof window === 'undefined') return { vw: 375, vh: 667, insets: { top: 0, right: 0, bottom: 0, left: 0 } };
  return { vw: window.innerWidth, vh: window.innerHeight, insets: readSafeAreaInsets() };
}

const sameViewport = (a, b) =>
  a.vw === b.vw && a.vh === b.vh && ['top', 'right', 'bottom', 'left'].every((k) => a.insets[k] === b.insets[k]);

/** Pure layout maths, exported for testing. All sizes in CSS pixels. */
export function computeStageLayout({ vw, vh, insets, aspect, pageCount = 6 }) {
  const pad = clamp((Math.min(vw, vh) - 480) * 0.25, 0, L.framePaddingMaxPx);
  const padding = { top: insets.top + pad, right: insets.right + pad, bottom: insets.bottom + pad, left: insets.left + pad };
  const availW = Math.max(vw - padding.left - padding.right, 1);
  const availH = Math.max(vh - padding.top - padding.bottom, 1);
  const fullW = Math.min(availW, availH * aspect);
  const fullH = fullW / aspect;
  const bands = { nav: NAV_BAND_PX, music: MUSIC_BAND_PX };

  // Landscape phones: artwork + side panel.
  if (vw > vh && fullW < L.readableFrameMinPx && availW - fullW >= L.spreadPanelMinPx) {
    const panelW = Math.min(L.spreadPanelMaxPx, availW - fullW);
    const boxW = fullW + panelW;
    const artworkPct = (fullW / boxW) * 100;
    const navCompact = navPillWidth(pageCount, false) > panelW - 2 * L.controlGapPx;
    const pillW = navPillWidth(pageCount, navCompact);
    const musicInNavRow = panelW / 2 - pillW / 2 >= L.controlSizePx + 2 * L.controlGapPx;
    const zoneTop = musicInNavRow ? 2 * L.controlGapPx : MUSIC_BAND_PX;
    return {
      mode: 'spread',
      boxW,
      boxH: fullH,
      artworkPct,
      typeUnit: Math.min(panelW / TYPE_ZONE_RATIO, fullW) / 100,
      navPos: 'panel',
      navCompact,
      musicPos: musicInNavRow ? 'panel-end' : 'panel-top',
      rounded: true,
      padding,
      bands,
      spreadZone: {
        top: `${zoneTop}px`,
        left: `calc(${artworkPct}% + ${2 * L.controlGapPx}px)`,
        width: `calc(${100 - artworkPct}% - ${4 * L.controlGapPx}px)`,
        height: `calc(100% - ${zoneTop + NAV_BAND_PX}px)`,
      },
    };
  }

  // Portrait / single card.
  let w = fullW;
  let h = fullH;
  let navPos = 'overlay';
  if (availH - fullH >= NAV_BAND_PX) {
    navPos = 'below';
  } else {
    const shrunkH = availH - NAV_BAND_PX;
    const shrunkW = shrunkH * aspect;
    if (shrunkW >= fullW * MAX_SHRINK) {
      w = shrunkW;
      h = shrunkH;
      navPos = 'below';
    }
  }
  // Dots only when they fit across the card (overlay) or the screen (below) with a margin.
  const navRoom = (navPos === 'below' ? availW : w) - 2 * L.controlGapPx;
  const navCompact = navPillWidth(pageCount, false) > navRoom;
  const musicPos = navPos === 'below' && availH - h - NAV_BAND_PX >= MUSIC_BAND_PX ? 'above' : 'overlay';

  return {
    mode: 'single',
    boxW: w,
    boxH: h,
    artworkPct: 100,
    typeUnit: w / 100,
    navPos,
    navCompact,
    musicPos,
    rounded: w < vw - 1 || h < vh - 1,
    padding,
    bands,
    spreadZone: null,
  };
}

/** Live layout: recomputed on resize, rotation and mobile browser toolbar changes. */
export function useStageLayout(aspectRatio, pageCount) {
  const [viewport, setViewport] = useState(readViewport);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const next = readViewport();
        setViewport((prev) => (sameViewport(prev, next) ? prev : next));
      });
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return useMemo(() => computeStageLayout({ ...viewport, aspect: aspectRatio, pageCount }), [viewport, aspectRatio, pageCount]);
}
