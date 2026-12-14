import { useMemo } from 'react';
import { colors } from '../../constants/theme';
import { buildPetals } from '../../animations/motifVariants';

/**
 * Marigold and rose petals drifting across the patrika. `count` comes from the motion
 * level (0 under reduced motion, a handful on low-end devices). Never intercepts input.
 * Animated by CSS keyframes (.pk-petal in index.css): transforms only, run by the
 * compositor, so they cost no script work and never stutter while a page turns.
 */
export default function FlowerPetalLayer({ count = 0 }) {
  const petals = useMemo(() => buildPetals(count, colors.petals.length), [count]);
  if (!count) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {petals.map((petal) => (
        <div
          key={petal.id}
          className="pk-petal absolute top-0 h-full w-0"
          style={{ left: petal.left, '--dur': `${petal.duration}s`, '--delay': `${petal.delay}s`, '--sway': `${petal.sway}px`, '--spin': `${petal.spin}deg` }}
        >
          <span className="pk-petal__leaf absolute block" style={{ top: -petal.size * 1.6, width: petal.size, height: petal.size * 1.25, opacity: petal.opacity }}>
            <svg viewBox="0 0 20 25" className="block h-full w-full" focusable="false">
              <path d="M10 0 C16 6 20 14 10 25 C0 14 4 6 10 0 Z" fill={colors.petals[petal.colorIndex]} />
              <path d="M10 4 L10 20" stroke={colors.petalVein} strokeWidth="1" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      ))}
    </div>
  );
}
