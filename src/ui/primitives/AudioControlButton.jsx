import { textStyles } from '../../constants/theme';

/**
 * Music on/off toggle. A real <button> with aria-pressed, so it is reachable by keyboard,
 * announced as a toggle by screen readers, and never steals or traps focus.
 * Renders nothing when no playable audio file is available.
 */
export default function AudioControlButton({ isAvailable, isPlaying, isBlocked, onToggle, title }) {
  if (!isAvailable) return null;
  const actionHint = isPlaying ? 'Pause music' : 'Play music';

  return (
    <div className="flex items-center gap-2">
      {isBlocked && (
        <button type="button" role="status" className="pk-chip pk-chip--unmute" style={textStyles.ui} onClick={onToggle}>
          🔇 Tap to unmute music
        </button>
      )}
      <button type="button" className="pk-control" onClick={onToggle} aria-pressed={isPlaying} aria-label={title} title={actionHint}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none" />
          {isPlaying ? (
            <>
              <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
              <path d="M18 6.5a7.8 7.8 0 0 1 0 11" />
            </>
          ) : (
            <>
              <path d="M16 9.5l5 5" />
              <path d="M21 9.5l-5 5" />
            </>
          )}
        </svg>
      </button>
    </div>
  );
}
