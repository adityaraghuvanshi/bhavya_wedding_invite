/**
 * Where to crop the artwork when it covers a screen narrower than itself (phones, see
 * useStageLayout's "cover" mode), so the couple is never cut off.
 *
 * The screen shows a window `visible` wide (a fraction of the artwork's width). Centred is
 * the default; if that would cut into the couple (e.g. Mehendi, where the groom stands at
 * the artwork's right edge), the window slides just far enough to keep the couple whole.
 * A couple wider than the window is centred instead. Recomputed for every screen size.
 *
 * Returns the horizontal focus, 0 (show the left edge) … 0.5 (centred) … 1 (right edge).
 */
const SUBJECT_MARGIN = 0.02; // a little breathing room beyond the couple's outline

/** The couple's horizontal extent in a page's layers, as fractions of the artwork's width. */
export function subjectOf(layers) {
  const couples = layers?.items.filter((item) => item.kind === 'couple') ?? [];
  if (!couples.length) return null;
  return {
    from: Math.max(0, Math.min(...couples.map((c) => c.left)) / 100 - SUBJECT_MARGIN),
    to: Math.min(1, Math.max(...couples.map((c) => c.left + c.width)) / 100 + SUBJECT_MARGIN),
  };
}

export function coverFocus(subject, { fit, boxW, boxH }, aspect) {
  if (fit !== 'cover' || !subject || !aspect) return 0.5;
  const drawnW = Math.max(boxW, boxH * aspect);
  const visible = boxW / drawnW;
  const slack = 1 - visible;
  if (slack <= 0.001) return 0.5;

  const centred = slack / 2;
  let offset;
  if (subject.to - subject.from <= visible) {
    // Smallest move from centre that keeps [from, to] inside [offset, offset + visible].
    offset = Math.min(Math.max(centred, subject.to - visible), subject.from);
  } else {
    offset = (subject.from + subject.to) / 2 - visible / 2;
  }
  offset = Math.min(Math.max(offset, 0), slack);
  return offset / slack;
}
