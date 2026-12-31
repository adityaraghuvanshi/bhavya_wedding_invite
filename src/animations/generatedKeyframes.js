/**
 * Keyframes written with their real numbers.
 *
 * A keyframe that reads a CSS variable (`rotate(var(--amp))`) cannot be played by the
 * browser's compositor: the page's main thread must recalculate style on every frame, which
 * is what made the busiest pages (Sangeet's beams and tails, Haldi's lanterns) stutter on
 * phones. Keyframes with literal values run entirely off the main thread. Each distinct set
 * of numbers gets its own @keyframes rule, added once to the document and re-used.
 */
const added = new Set();
let sheet = null;

function addKeyframes(name, body) {
  if (typeof document === 'undefined' || added.has(name)) return name;
  added.add(name);
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = 'pk-generated-keyframes';
    document.head.append(sheet);
  }
  sheet.append(document.createTextNode(`@keyframes ${name}{${body}}`));
  return name;
}

const slug = (n) => String(n).replace('-', 'm').replace('.', '_');
const EASE_IN = 'cubic-bezier(0.33,0.66,0.66,1)';
const EASE_MID = 'cubic-bezier(0.37,0,0.63,1)';
const EASE_OUT = 'cubic-bezier(0.33,0,0.66,0.34)';

/** Pendulum: rests moving, slows at each end, speeds through the middle (lanterns, flowers). */
export function swingName(amp) {
  const a = Number(amp);
  return addKeyframes(
    `pk-swing-${slug(a)}`,
    `0%{transform:rotate(0deg);animation-timing-function:${EASE_IN}}` +
      `25%{transform:rotate(${a}deg);animation-timing-function:${EASE_MID}}` +
      `75%{transform:rotate(${-a}deg);animation-timing-function:${EASE_OUT}}` +
      '100%{transform:rotate(0deg)}',
  );
}

/** A tail drifts and trails a little behind itself (skew), like heavy feathers in a breeze. */
export function tailSwayName(amp) {
  const a = Number(amp);
  return addKeyframes(
    `pk-tail-${slug(a)}`,
    `0%{transform:rotate(0deg) skewX(0deg);animation-timing-function:${EASE_IN}}` +
      `25%{transform:rotate(${a}deg) skewX(${-a * 0.5}deg);animation-timing-function:${EASE_MID}}` +
      `75%{transform:rotate(${-a}deg) skewX(${a * 0.5}deg);animation-timing-function:${EASE_OUT}}` +
      '100%{transform:rotate(0deg) skewX(0deg)}',
  );
}

/** A stage-light beam sweeping from one angle to another. */
export function sweepName(from, to) {
  return addKeyframes(`pk-sweep-${slug(from)}-${slug(to)}`, `from{transform:rotate(${from}deg)}to{transform:rotate(${to}deg)}`);
}
