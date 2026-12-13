/**
 * DISCO LIGHTS — the Sangeet page's lighting rig (rendered by ui/primitives/DiscoLights).
 * Positions are % of the page; angles are degrees from straight down (positive swings the
 * beam's far end to the left). Colours are theme indices: disco 0 magenta, 1 cyan, 2 violet,
 * 3 gold; discoSpark 0–4 (4 is white).
 *
 * Per motion level: `full` sweeps every beam, cycles their colours and twinkles all the
 * reflections; `lite` (low-end phones) keeps two beams a ball and fewer reflections, without
 * the colour cycle; `none` (reduced motion) leaves the lights on, standing still.
 */

/** Mirror balls hanging from the top corners of the page, clear of the arch and its title. */
export const DISCO_BALLS = [
  {
    x: 11,
    drop: 6, // string length, % of page height
    beams: [
      { color: 0, from: -12, to: -58, dur: 5.2, delay: 0 },
      { color: 1, from: -30, to: -72, dur: 6.4, delay: 1.1 },
      { color: 2, from: 4, to: -40, dur: 7.1, delay: 0.5 },
      { color: 3, from: -48, to: -20, dur: 5.8, delay: 2.0 },
    ],
  },
  {
    x: 89,
    drop: 9,
    beams: [
      { color: 1, from: 12, to: 58, dur: 5.6, delay: 0.7 },
      { color: 0, from: 30, to: 70, dur: 6.8, delay: 0 },
      { color: 3, from: -4, to: 40, dur: 7.4, delay: 1.6 },
      { color: 2, from: 50, to: 20, dur: 6.1, delay: 0.3 },
    ],
  },
];

/** Reflections from the mirror balls: where they twinkle, how big (% of width), colour. */
export const DISCO_SPARKS = [
  { x: 6, y: 22, size: 1.6, color: 0, dur: 2.4, delay: 0 },
  { x: 18, y: 31, size: 1.1, color: 4, dur: 1.9, delay: 0.8 },
  { x: 9, y: 46, size: 1.4, color: 1, dur: 2.8, delay: 1.5 },
  { x: 22, y: 61, size: 1.2, color: 3, dur: 2.2, delay: 0.4 },
  { x: 7, y: 70, size: 1.8, color: 2, dur: 3.1, delay: 2.1 },
  { x: 30, y: 15, size: 1.0, color: 4, dur: 1.7, delay: 1.2 },
  { x: 70, y: 14, size: 1.2, color: 3, dur: 2.0, delay: 0.2 },
  { x: 83, y: 26, size: 1.6, color: 2, dur: 2.6, delay: 1.0 },
  { x: 93, y: 38, size: 1.1, color: 4, dur: 1.8, delay: 1.8 },
  { x: 80, y: 52, size: 1.5, color: 0, dur: 2.9, delay: 0.6 },
  { x: 94, y: 64, size: 1.3, color: 1, dur: 2.3, delay: 2.4 },
  { x: 76, y: 72, size: 1.0, color: 4, dur: 1.6, delay: 0.9 },
  { x: 14, y: 84, size: 1.4, color: 3, dur: 2.7, delay: 1.3 },
  { x: 88, y: 86, size: 1.6, color: 0, dur: 2.5, delay: 0.1 },
  { x: 50, y: 92, size: 1.2, color: 1, dur: 2.1, delay: 1.7 },
  { x: 36, y: 79, size: 0.9, color: 4, dur: 1.9, delay: 2.6 },
  { x: 64, y: 81, size: 1.1, color: 2, dur: 2.4, delay: 0.5 },
  { x: 42, y: 6, size: 1.0, color: 0, dur: 2.2, delay: 1.9 },
];

export const DISCO_BY_LEVEL = {
  full: { beamsPerBall: 4, sparks: DISCO_SPARKS.length },
  lite: { beamsPerBall: 2, sparks: 8 },
  none: { beamsPerBall: 2, sparks: 8 },
};
