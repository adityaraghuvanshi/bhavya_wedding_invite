import { m } from 'motion/react';
import { colors, motifSizes } from '../../constants/theme';
import DiyaMotif from './DiyaMotif';

/**
 * Gold rule with a lotus-bud centre, optionally flanked by diyas. Decorative only.
 * With diyas, side padding keeps each diya's glow (which extends ~40% past the lamp)
 * inside the row, so it never counts as overflow for auto-fit.
 */
export default function OrnamentDivider({ revealVariants, withDiyas = false, flicker = true }) {
  return (
    <m.div variants={revealVariants} aria-hidden="true" className={`flex w-full items-center justify-center gap-[calc(var(--pk-s)*2)] ${withDiyas ? 'px-[calc(var(--pk-s)*3.4)]' : ''}`}>
      {withDiyas && <DiyaMotif size={motifSizes.diyaDivider} flicker={flicker} />}
      <svg viewBox="0 0 160 16" className="block h-auto min-w-0 shrink" style={{ width: motifSizes.ornamentWidth }} focusable="false">
        <path d="M4 8 H62" stroke={colors.gold} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M98 8 H156" stroke={colors.gold} strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="66" cy="8" r="1.8" fill={colors.gold} />
        <circle cx="94" cy="8" r="1.8" fill={colors.gold} />
        <path d="M80 1 C86 5 86 11 80 15 C74 11 74 5 80 1 Z" fill={colors.gold} />
        <path d="M80 4 C83 6.5 83 9.5 80 12 C77 9.5 77 6.5 80 4 Z" fill={colors.goldLight} />
      </svg>
      {withDiyas && <DiyaMotif size={motifSizes.diyaDivider} flicker={flicker} />}
    </m.div>
  );
}
