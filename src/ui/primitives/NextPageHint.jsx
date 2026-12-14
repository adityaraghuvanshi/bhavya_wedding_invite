/**
 * A subtle arrow at the page's edge so guests know there is more to see: "next" sits at the
 * right edge drifting left to right, "prev" at the left edge drifting right to left. Each is
 * also a button that turns the page (swiping, dragging and the arrow keys still work).
 */
export default function NextPageHint({ direction = 'next', onClick }) {
  const isPrev = direction === 'prev';
  return (
    <button type="button" className={`pk-next-hint pk-next-hint--${direction}`} onClick={onClick} aria-label={isPrev ? 'Previous page' : 'Next page'}>
      <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={isPrev ? { transform: 'scaleX(-1)' } : undefined}>
        <path d="M9 5l7 7-7 7" />
        <path d="M4 7l5 5-5 5" opacity="0.45" />
      </svg>
    </button>
  );
}
