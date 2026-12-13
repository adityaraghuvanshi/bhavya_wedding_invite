import { useMemo } from 'react';
import { m } from 'motion/react';
import { colors } from '../../constants/theme';
import { buildPetals, getPetalFall, getPetalSway } from '../../animations/motifVariants';

/**
 * Marigold and rose petals drifting across the patrika. `count` comes from the motion
 * level (0 under reduced motion, a handful on low-end devices). Never intercepts input.
 */
export default function FlowerPetalLayer({ count = 0 }) {
  const petals = useMemo(() => buildPetals(count, colors.petals.length), [count]);
  if (!count) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {petals.map((petal) => {
        const fall = getPetalFall(petal);
        const sway = getPetalSway(petal);
        return (
          <m.div key={petal.id} className="absolute top-0 h-full w-0" style={{ left: petal.left }} initial={fall.initial} animate={fall.animate}>
            <m.span
              className="absolute block"
              style={{ top: -petal.size * 1.6, width: petal.size, height: petal.size * 1.25, opacity: petal.opacity }}
              animate={sway.animate}
            >
              <svg viewBox="0 0 20 25" className="block h-full w-full" focusable="false">
                <path d="M10 0 C16 6 20 14 10 25 C0 14 4 6 10 0 Z" fill={colors.petals[petal.colorIndex]} />
                <path d="M10 4 L10 20" stroke={colors.petalVein} strokeWidth="1" strokeLinecap="round" />
              </svg>
            </m.span>
          </m.div>
        );
      })}
    </div>
  );
}
