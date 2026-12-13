import { AnimatePresence, m } from 'motion/react';
import { backdropFade } from '../../animations/motifVariants';

/**
 * Soft, blurred echo of the current page that fills the space around the patrika on
 * tall phones, tablets and desktops. Skipped on low-end devices (plain gradient instead).
 */
export default function PatrikaBackdrop({ image, enabled }) {
  if (!enabled) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <AnimatePresence initial={false}>
        <m.img key={image} src={image} alt="" className="pk-backdrop-art" {...backdropFade} />
      </AnimatePresence>
    </div>
  );
}
