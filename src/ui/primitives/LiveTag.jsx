import { textStyles } from '../../constants/theme';

const LABELS = { now: 'Now', next: 'Up next', today: 'Today', tomorrow: 'Tomorrow' };

/**
 * A small tag beside a date or a schedule item on the wedding days (IST): "Today",
 * "Tomorrow", "Now" (with a gently pulsing dot) or "Up next". Nothing for other states.
 */
export default function LiveTag({ kind }) {
  const label = LABELS[kind];
  if (!label) return null;
  return (
    <span className={`pk-live-tag pk-live-tag--${kind}`} style={textStyles.liveTag}>
      {kind === 'now' && <span aria-hidden="true" className="pk-live-tag__dot" />}
      {label}
    </span>
  );
}
