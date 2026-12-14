/**
 * A subtle arrow at the page's right edge, drifting left to right, so guests know there is
 * more to see. It is also a button: a tap or click turns to the next page (swiping, dragging
 * and the arrow keys still work everywhere).
 */
export default function NextPageHint({ onNext }) {
  return (
    <button type="button" className="pk-next-hint" onClick={onNext} aria-label="Next page">
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 5l7 7-7 7" />
        <path d="M4 7l5 5-5 5" opacity="0.45" />
      </svg>
    </button>
  );
}
