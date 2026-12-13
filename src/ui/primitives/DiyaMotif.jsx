import { useId } from 'react';
import { m } from 'motion/react';
import { colors } from '../../constants/theme';
import { diyaFlameVariants, diyaGlowVariants } from '../../animations/motifVariants';

/**
 * A clay diya with a living flame. Built from HTML layers so the glow and flame animate
 * on the compositor (opacity + scale only). Decorative: hidden from assistive tech.
 */
export default function DiyaMotif({ size = '2.5rem', flicker = true, className = '' }) {
  const clayId = useId();
  const flameId = useId();
  const state = flicker ? 'flicker' : 'still';

  return (
    <span aria-hidden="true" className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
      <m.span
        className="absolute rounded-full"
        style={{
          inset: '-30% -40% 10% -40%',
          background: `radial-gradient(circle at 50% 55%, ${colors.diyaGlow} 0%, ${colors.diyaGlowEdge} 68%)`,
        }}
        variants={diyaGlowVariants}
        initial="still"
        animate={state}
      />
      <m.span
        className="absolute block"
        style={{ left: '39%', width: '22%', top: '6%', height: '50%', transformOrigin: '50% 100%' }}
        variants={diyaFlameVariants}
        initial="still"
        animate={state}
      >
        <svg viewBox="0 0 20 40" className="block h-full w-full" focusable="false">
          <defs>
            <linearGradient id={flameId} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor={colors.flameInner} />
              <stop offset="100%" stopColor={colors.flameOuter} />
            </linearGradient>
          </defs>
          <path d="M10 1 C14 10 19 18 17 28 C15.5 35 12.5 39 10 39 C7.5 39 4.5 35 3 28 C1 18 6 10 10 1 Z" fill={`url(#${flameId})`} />
          <path d="M10 13 C12.5 19 15 24 14 30 C13 35 11.5 37 10 37 C8.5 37 7 35 6 30 C5 24 7.5 19 10 13 Z" fill={colors.flameInner} />
          <ellipse cx="10" cy="32" rx="2.6" ry="4" fill={colors.flameCore} />
        </svg>
      </m.span>
      <svg viewBox="0 0 64 32" className="absolute bottom-0 left-0 block w-full" style={{ height: '50%' }} focusable="false">
        <defs>
          <linearGradient id={clayId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.diyaClay} />
            <stop offset="100%" stopColor={colors.diyaClayDark} />
          </linearGradient>
        </defs>
        <path d="M3 9 C5 22 19 31 32 31 C45 31 59 22 61 9 Z" fill={`url(#${clayId})`} />
        <ellipse cx="32" cy="9" rx="29" ry="4.5" fill={colors.diyaRim} />
        <ellipse cx="32" cy="9" rx="22" ry="2.6" fill={colors.diyaClayDark} />
        <path d="M32 9 L32 3.5" stroke={colors.diyaClayDark} strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}
