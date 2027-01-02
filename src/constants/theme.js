/**
 * THEME — the single source of truth for every colour, font family and font size
 * used by the patrika. UI components never hardcode these values: they either read
 * the tokens below directly (e.g. PatrikaText, DiyaMotif) or consume the CSS custom
 * properties synced from them (`var(--pk-color-…)`, `var(--pk-font-…)`, `var(--pk-fs-…)`).
 */

/* ───────────────────────────── Colours ───────────────────────────── */
export const colors = {
  // Ink & text — all pass WCAG AA (most AAA) on `parchment` / `parchmentScrim`.
  ink: '#3B1E14', //          body copy · ≈13:1 on parchment
  maroon: '#5E1624', //       headings & names · ≈12:1 on parchment
  maroonDeep: '#3D0C16', //   controls, focus ring
  goldDeep: '#7A4E0E', //     kicker / accent text · ≈6.8:1 on parchment
  gold: '#B8862B', //         decorative only (dividers, diya rims) — never body text
  goldLight: '#E9C77B', //    decorative highlights

  // Surfaces
  parchment: '#FFF8EC',
  poojaPaper: '#F3E5CD', //  the Pooja page artwork's own paper, around it where it is shown whole
  parchmentScrim: 'rgba(255, 248, 236, 0.80)', // soft halo behind overlaid text
  parchmentScrimEdge: 'rgba(255, 248, 236, 0)',
  controlSurface: 'rgba(255, 248, 236, 0.92)',
  controlSurfaceHover: 'rgba(255, 238, 214, 0.98)',
  controlBorder: 'rgba(94, 22, 36, 0.35)',
  backdropTop: '#2A0F14', //  area around the patrika on tablet / desktop
  backdropBottom: '#4A1A1F',
  backdropText: '#FBE9D0',
  loaderSurface: '#FFF3E2',

  // Live schedule (wedding days): today's occasion highlighted, tags
  liveWash: 'rgba(233, 199, 123, 0.34)', // soft gold behind the occasion happening now
  liveTagWash: 'rgba(233, 199, 123, 0.45)', // "Today" / "Tomorrow" tag
  liveDot: '#D9480F', //                       the pulsing dot in the "Now" tag

  // Focus & state
  focusRing: '#3D0C16',
  focusRingHalo: '#FFF8EC',

  // Shadows
  frameShadow: 'rgba(0, 0, 0, 0.45)',
  popEdge: 'rgba(59, 30, 20, 0.38)', // thin dark rim that lifts the 3D couple cut-outs off the page
  popSheen: 'rgba(255, 250, 238, 0.26)', // light gliding across a 3D cut-out as it turns
  textGlow: 'rgba(255, 248, 236, 0.9)',

  // Diya
  diyaClay: '#9C4A1E',
  diyaClayDark: '#6E2F10',
  diyaRim: '#D9A441',
  flameOuter: '#F59E0B',
  flameInner: '#FDE68A',
  flameCore: '#FFFBEB',
  diyaGlow: 'rgba(253, 186, 72, 0.55)',
  diyaGlowEdge: 'rgba(253, 186, 72, 0)',
  lampGlowCore: 'rgba(255, 228, 150, 0.8)', // the Pooja page's brass lamp flames
  lampGlowEdge: 'rgba(255, 176, 72, 0.3)',

  // Drifting petals (marigold, rose, blush, saffron)
  petals: ['#F59E0B', '#E85D75', '#F6A5B8', '#F97316', '#FBBF24'],
  petalVein: 'rgba(255, 255, 255, 0.45)',

  // Sangeet disco lights: beam colours (magenta, cyan, violet, gold) and the twinkling
  // sparkles. Beams are translucent so the artwork shows through.
  disco: ['rgba(255, 46, 160, 0.30)', 'rgba(0, 200, 255, 0.28)', 'rgba(150, 80, 255, 0.28)', 'rgba(255, 196, 40, 0.32)'],
  discoSpark: ['#FF4FB8', '#2FD6FF', '#A974FF', '#FFD34D', '#FFFFFF'],
  discoDim: 'rgba(40, 10, 60, 0.16)', // a faint dusk over the page so the lights read as light

  // Zone outlines when tuning layouts with ?zones
  debugZone: 'rgba(37, 99, 235, 0.85)',
  debugZoneFill: 'rgba(37, 99, 235, 0.08)',
};

/* ─────────────────────────── Font families ─────────────────────────── */
// Self-hosted via @fontsource (imported in src/main.jsx) so the patrika works offline.
export const fontFamilies = {
  display: "'Cinzel', 'Trajan Pro', Georgia, serif", //              "Jai Jinendra", headings
  script: "'Great Vibes', 'Segoe Script', cursive", //                bride & groom names
  body: "'Cormorant Garamond', Garamond, Georgia, serif", //          messages, ceremony details
  devanagari: "'Tiro Devanagari Hindi', 'Noto Serif Devanagari', 'Mangal', serif",
  ui: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", //  controls & loader
};

export const fontWeights = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
};

/* ──────────────────────────── Font sizes ──────────────────────────── */
// Mobile-first fluid scale tied to the patrika's own width (not the screen), so text scales
// with the page artwork from a 320px phone up to iPad and desktop frames, clamped
// so it never drops below a legible size or grows oversized on large screens.
//
//   --pk-u   = 1% of the patrika's type width, set per screen by logic/useStageLayout
//   --pk-fit = 0.86–1 auto-fit factor, set per page by logic/useFitText so copy
//              never spills out of its text zone on small or unusual screens
const fluid = (min, units, max) =>
  `calc(clamp(${min}, calc(${units} * var(--pk-u, 3.75px)), ${max}) * var(--pk-fit, 1))`;

export const fontSizes = {
  invocationDevanagari: fluid('1.125rem', 5.4, '1.875rem'),
  invocation: fluid('1.25rem', 6.2, '2.375rem'),
  kicker: fluid('0.875rem', 3.7, '1.25rem'),
  names: fluid('2.25rem', 11.5, '3.875rem'), //          welcome page: Groom weds Bride on one line
  weds: fluid('1.0625rem', 5, '1.75rem'),
  namesInline: fluid('1.75rem', 8.5, '3rem'), //  closing page: both names on one line
  eventTitle: fluid('1.625rem', 8, '3rem'),
  eventTitleHindi: fluid('1.875rem', 9.5, '3.5rem'), // page headings are in Hindi
  eventTitleDevanagari: fluid('1.25rem', 6.5, '2.375rem'),
  body: fluid('1rem', 4.3, '1.5rem'),
  detail: fluid('0.9375rem', 4, '1.375rem'),
  small: fluid('0.875rem', 3.5, '1.125rem'),
  scheduleDate: fluid('0.875rem', 3.7, '1.25rem'),
  scheduleHighlight: fluid('0.9375rem', 4, '1.375rem'),
  liveTag: fluid('0.625rem', 2.6, '0.8125rem'), //  "Now" / "Up next" / "Today" tags
  // Controls & loader: fixed, never shrunk by auto-fit.
  ui: '0.875rem',
  uiLarge: '1rem',
};

/** Sizes of decorative motifs; they scale and auto-fit together with the text. */
export const motifSizes = {
  diyaSmall: fluid('1.125rem', 5.4, '1.75rem'),
  diyaDivider: fluid('1.75rem', 8, '2.75rem'),
  ornamentWidth: fluid('7rem', 40, '12rem'),
  diyaLoader: '3.5rem',
};

export const lineHeights = {
  tight: 1.1,
  snug: 1.25,
  normal: 1.45,
  relaxed: 1.6,
};

export const letterSpacings = {
  normal: '0',
  wide: '0.04em',
  wider: '0.12em',
};

/* ──────────────────────────── Shadows ──────────────────────────── */
export const shadows = {
  // A soft parchment halo keeps overlaid text legible over any part of the artwork.
  textHalo: `0 0 10px ${colors.textGlow}, 0 0 2px ${colors.textGlow}`,
  frame: `0 24px 60px ${colors.frameShadow}`,
  pageEdge: `-14px 0 28px ${colors.frameShadow}`,
  control: `0 4px 14px ${colors.frameShadow}`,
};

/* ──────────────────────────── Text styles ──────────────────────────── */
// Named combinations of the tokens above; <PatrikaText variant="…"> renders these.
export const textStyles = {
  invocationDevanagari: {
    fontFamily: fontFamilies.devanagari,
    fontSize: fontSizes.invocationDevanagari,
    fontWeight: fontWeights.regular,
    color: colors.goldDeep,
    lineHeight: lineHeights.snug,
  },
  invocation: {
    fontFamily: fontFamilies.display,
    fontSize: fontSizes.invocation,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
    lineHeight: lineHeights.tight,
    letterSpacing: letterSpacings.wide,
  },
  kicker: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.kicker,
    fontWeight: fontWeights.semibold,
    fontStyle: 'italic',
    color: colors.goldDeep,
    lineHeight: lineHeights.snug,
  },
  names: {
    fontFamily: fontFamilies.script,
    fontSize: fontSizes.names,
    fontWeight: fontWeights.regular,
    color: colors.maroon,
    lineHeight: lineHeights.tight,
  },
  namesInline: {
    fontFamily: fontFamilies.script,
    fontSize: fontSizes.namesInline,
    fontWeight: fontWeights.regular,
    color: colors.maroon,
    lineHeight: lineHeights.tight,
  },
  weds: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.weds,
    fontWeight: fontWeights.semibold,
    fontStyle: 'italic',
    color: colors.goldDeep,
    lineHeight: lineHeights.tight,
  },
  eventTitleDevanagari: {
    fontFamily: fontFamilies.devanagari,
    fontSize: fontSizes.eventTitleDevanagari,
    fontWeight: fontWeights.regular,
    color: colors.goldDeep,
    lineHeight: lineHeights.snug,
  },
  eventTitleHindi: {
    fontFamily: fontFamilies.devanagari,
    fontSize: fontSizes.eventTitleHindi,
    fontWeight: fontWeights.regular,
    color: colors.maroon,
    lineHeight: lineHeights.snug,
  },
  eventTitle: {
    fontFamily: fontFamilies.display,
    fontSize: fontSizes.eventTitle,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
    lineHeight: lineHeights.tight,
    letterSpacing: letterSpacings.wide,
  },
  tagline: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.semibold,
    fontStyle: 'italic',
    color: colors.ink,
    lineHeight: lineHeights.snug,
  },
  body: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.body,
    fontWeight: fontWeights.medium,
    color: colors.ink,
    lineHeight: lineHeights.normal,
  },
  detail: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.detail,
    fontWeight: fontWeights.semibold,
    color: colors.ink,
    lineHeight: lineHeights.snug,
  },
  detailStrong: {
    fontFamily: fontFamilies.display,
    fontSize: fontSizes.detail,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
    lineHeight: lineHeights.snug,
    letterSpacing: letterSpacings.wide,
  },
  scheduleDate: {
    fontFamily: fontFamilies.display,
    fontSize: fontSizes.scheduleDate,
    fontWeight: fontWeights.semibold,
    color: colors.goldDeep,
    lineHeight: lineHeights.snug,
    letterSpacing: letterSpacings.wide,
  },
  scheduleTime: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.detail,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
    lineHeight: lineHeights.snug,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  },
  scheduleName: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.detail,
    fontWeight: fontWeights.semibold,
    color: colors.ink,
    lineHeight: lineHeights.snug,
  },
  scheduleNameHighlight: {
    fontFamily: fontFamilies.display,
    fontSize: fontSizes.scheduleHighlight,
    fontWeight: fontWeights.semibold,
    color: colors.maroon,
    lineHeight: lineHeights.snug,
  },
  scheduleVenue: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.small,
    fontWeight: fontWeights.medium,
    fontStyle: 'italic',
    color: colors.ink,
    lineHeight: lineHeights.tight,
  },
  liveTag: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.liveTag,
    fontWeight: fontWeights.semibold,
    lineHeight: 1,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  },
  small: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.small,
    fontWeight: fontWeights.medium,
    color: colors.ink,
    lineHeight: lineHeights.snug,
  },
  hint: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.small,
    fontWeight: fontWeights.semibold,
    fontStyle: 'italic',
    color: colors.goldDeep,
    lineHeight: lineHeights.snug,
  },
  ui: {
    fontFamily: fontFamilies.ui,
    fontSize: fontSizes.ui,
    fontWeight: fontWeights.medium,
    color: colors.maroonDeep,
    lineHeight: lineHeights.snug,
  },
  loader: {
    fontFamily: fontFamilies.body,
    fontSize: fontSizes.uiLarge,
    fontWeight: fontWeights.semibold,
    fontStyle: 'italic',
    color: colors.goldDeep,
    lineHeight: lineHeights.snug,
  },
};

/* ──────────────────────────── Layout tokens ──────────────────────────── */
// Pixel values are read by logic/useStageLayout to size the patrika for each screen.
export const layout = {
  controlSizePx: 44, //        minimum touch target for every button
  controlGapPx: 8, //          breathing room between the music button and the screen edge
  spreadPanelMinPx: 280, //    landscape phones: narrowest text panel beside the artwork
  spreadPanelMaxPx: 460, //    …and the widest its text is sized for
  readableFrameMinPx: 330, //  below this width, landscape switches to artwork + side panel
};

/* ───────────────────── CSS custom-property sync ───────────────────── */
const toKebab = (key) => key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** Flattens the tokens into `--pk-*` CSS custom properties. */
export function buildThemeCssVariables() {
  const vars = {};
  for (const [key, value] of Object.entries(colors)) {
    if (Array.isArray(value)) value.forEach((v, i) => (vars[`--pk-color-${toKebab(key)}-${i}`] = v));
    else vars[`--pk-color-${toKebab(key)}`] = value;
  }
  for (const [key, value] of Object.entries(fontFamilies)) vars[`--pk-font-${toKebab(key)}`] = value;
  // Fluid sizes depend on per-page --pk-u / --pk-fit, so they are applied inline via
  // textStyles; only the fixed sizes are exposed as global custom properties.
  for (const [key, value] of Object.entries(fontSizes)) {
    if (!value.includes('var(')) vars[`--pk-fs-${toKebab(key)}`] = value;
  }
  for (const [key, value] of Object.entries(fontWeights)) vars[`--pk-weight-${toKebab(key)}`] = String(value);
  for (const [key, value] of Object.entries(shadows)) vars[`--pk-shadow-${toKebab(key)}`] = value;
  vars['--pk-control-size'] = `${layout.controlSizePx}px`;
  vars['--pk-control-gap'] = `${layout.controlGapPx}px`;
  return vars;
}

/** Writes every theme token onto :root so CSS and Tailwind arbitrary values can use them. */
export function applyThemeCssVariables(root = document.documentElement) {
  for (const [name, value] of Object.entries(buildThemeCssVariables())) root.style.setProperty(name, value);
  root.style.colorScheme = 'light';
}

const theme = { colors, fontFamilies, fontWeights, fontSizes, motifSizes, lineHeights, letterSpacings, shadows, textStyles, layout };
export default theme;
