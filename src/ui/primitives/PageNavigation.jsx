import { textStyles } from '../../constants/theme';

/**
 * Accessible alternative to swiping: Previous / Next buttons and one dot per page.
 * Where the dots would not fit (narrow phones, landscape panel) a compact "3 / 10"
 * counter replaces them; page changes are still announced by the deck's live region.
 * Buttons stay focusable at the ends (aria-disabled) so keyboard focus is never dropped.
 */
const Chevron = ({ flip = false }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M9 5l7 7-7 7" />
  </svg>
);

export default function PageNavigation({ labels, index, isFirst, isLast, onPrev, onNext, onGoTo, placement = 'overlay', compact = false }) {
  return (
    <nav id="patrika-nav" aria-label="Patrika pages" tabIndex={-1} className={`pk-nav pk-nav--${placement}`}>
      <button type="button" className="pk-control" onClick={onPrev} aria-disabled={isFirst} aria-label="Previous page">
        <Chevron flip />
      </button>
      {compact ? (
        <p className="pk-nav-counter" style={textStyles.ui}>
          <span className="sr-only">Page </span>
          {index + 1}
          <span aria-hidden="true"> / </span>
          <span className="sr-only"> of </span>
          {labels.length}
        </p>
      ) : (
      <ol className="flex items-center">
        {labels.map((label, i) => (
          <li key={label} className="flex">
            <button
              type="button"
              className="pk-dot"
              onClick={() => onGoTo(i)}
              aria-label={`Page ${i + 1}: ${label}`}
              aria-current={i === index ? 'page' : undefined}
            >
              <span className="pk-dot-mark" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      )}
      <button type="button" className="pk-control" onClick={onNext} aria-disabled={isLast} aria-label="Next page">
        <Chevron />
      </button>
    </nav>
  );
}
