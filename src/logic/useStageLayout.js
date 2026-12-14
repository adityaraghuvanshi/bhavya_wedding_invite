import { useEffect, useMemo, useState } from 'react';
import { layout as L } from '../constants/theme';

/**
 * Fits the patrika to the guest's screen. There is no page navigation bar: guests swipe
 * (or drag with the mouse, or use the arrow keys), so the page gets the whole screen.
 *
 *  cover   (phones in portrait, and any screen close to the artwork's shape): the page fills
 *          the entire screen edge to edge. The artwork covers it like a background, trimming
 *          at most MAX_COVER_CROP of its width (or height), and the text zones are placed
 *          on the screen, so they always stay fully visible.
 *  card    (iPads in portrait, desktops and other screens far from the artwork's shape,
 *          where covering would cut off most of the picture): the page runs the full height
 *          of the screen, made up to MAX_CARD_CROP_H wider than the artwork by trimming a
 *          little off its top and bottom, with a blurred echo of the artwork on either side.
 *  spread  (landscape phones, where a full-height page would be too narrow to read, and
 *          landscape touch tablets such as iPads, where it would leave most of the screen
 *          empty): artwork on the left at full height, the page's text in a panel beside it.
 *
 * The music button floats over the page's top-right corner (inside notch / home-bar safe
 * areas), or at the top of the text panel on landscape phones.
 */
/** Most of the artwork that may be trimmed to fill a screen narrower than it (decorative sides). */
const MAX_COVER_CROP_W = 0.25;
/** …and a screen wider than it (the couple stands at the bottom, titles sit at the top). */
const MAX_COVER_CROP_H = 0.15;
/** How much of the artwork's height a card may trim to be wider (and its text larger). */
const MAX_CARD_CROP_H = 0.12;
const COARSE_POINTER_QUERY = '(pointer: coarse)';
const MUSIC_BAND_PX = L.controlSizePx + 2 * L.controlGapPx;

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
  if (typeof window === 'undefined') return { vw: 375, vh: 667, touch: true, insets: { top: 0, right: 0, bottom: 0, left: 0 } };
  const touch = window.matchMedia?.(COARSE_POINTER_QUERY).matches ?? false;
  return { vw: window.innerWidth, vh: window.innerHeight, touch, insets: readSafeAreaInsets() };
}

const sameViewport = (a, b) =>
  a.vw === b.vw && a.vh === b.vh && a.touch === b.touch && ['top', 'right', 'bottom', 'left'].every((k) => a.insets[k] === b.insets[k]);

/** Pure layout maths, exported for testing. All sizes in CSS pixels. */
export function computeStageLayout({ vw, vh, insets, aspect, touch = false }) {
  const screen = vw / vh;
  // backdrop: whether screen shows around the page (filled with a blurred echo of it).
  const base = { safe: insets, spreadZone: null, artworkPct: 100, musicPos: 'overlay', backdrop: false };

  // Landscape phones and touch tablets: artwork + side panel, together filling the screen.
  const artW = vh * aspect;
  if (vw > vh && (artW < L.readableFrameMinPx || touch) && vw - artW >= L.spreadPanelMinPx) {
    const panelW = vw - artW;
    const artworkPct = (artW / vw) * 100;
    const gap = 2 * L.controlGapPx;
    const zoneTop = insets.top + MUSIC_BAND_PX;
    return {
      ...base,
      mode: 'spread',
      fit: 'contain',
      boxW: vw,
      boxH: vh,
      artworkPct,
      typeUnit: Math.min(Math.min(panelW, L.spreadPanelMaxPx) / 0.74, artW) / 100,
      musicPos: 'panel-top',
      spreadZone: {
        top: `${zoneTop}px`,
        left: `calc(${artworkPct}% + ${gap}px)`,
        width: `calc(${100 - artworkPct}% - ${2 * gap + insets.right}px)`,
        height: `calc(100% - ${zoneTop + gap + insets.bottom}px)`,
      },
    };
  }

  // Close enough to the artwork's shape: fill the whole screen.
  const cropW = screen < aspect ? 1 - screen / aspect : 0;
  const cropH = screen > aspect ? 1 - aspect / screen : 0;
  if (cropW <= MAX_COVER_CROP_W && cropH <= MAX_COVER_CROP_H) {
    return { ...base, mode: 'single', fit: 'cover', boxW: vw, boxH: vh, typeUnit: vw / 100 };
  }

  // Wide screens: a full-height card, a little wider than the artwork (trimming up to
  // MAX_CARD_CROP_H of its height, shared between top and bottom).
  if (screen > aspect) {
    const w = Math.min(vw, (vh * aspect) / (1 - MAX_CARD_CROP_H));
    return {
      ...base,
      mode: 'single',
      fit: 'cover',
      boxW: w,
      boxH: vh,
      typeUnit: w / 100,
      backdrop: true,
      safe: { top: insets.top, right: w >= vw - 1 ? insets.right : 0, bottom: 0, left: 0 },
    };
  }

  // Very tall, narrow screens: the whole page, as wide as the screen.
  const w = Math.min(vw, vh * aspect);
  const h = w / aspect;
  return {
    ...base,
    mode: 'single',
    fit: 'contain',
    boxW: w,
    boxH: h,
    typeUnit: w / 100,
    backdrop: true,
    // Only the edges that touch the screen need to keep clear of notches.
    safe: { top: h >= vh - 1 ? insets.top : 0, right: w >= vw - 1 ? insets.right : 0, bottom: 0, left: 0 },
  };
}

/** Live layout: recomputed on resize, rotation and mobile browser toolbar changes. */
export function useStageLayout(aspectRatio) {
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

  return useMemo(() => computeStageLayout({ ...viewport, aspect: aspectRatio }), [viewport, aspectRatio]);
}
