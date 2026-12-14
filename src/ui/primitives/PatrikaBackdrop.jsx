import { AnimatePresence, m } from 'motion/react';
import { backdropFade } from '../../animations/motifVariants';

/**
 * Soft, blurred echo of the current page that fills the space around the patrika on
 * tablets and desktops. Skipped on low-end devices (plain gradient instead).
 * `paper`: the first page instead continues its own cream paper to the screen's edges,
 * light and undimmed, so the whole screen reads as the invitation.
 */
export default function PatrikaBackdrop({ image, enabled, paper = false }) {
  if (!enabled && !paper) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <AnimatePresence initial={false}>
        <m.img key={`${image}-${paper}`} src={image} alt="" className={`pk-backdrop-art ${paper ? 'pk-backdrop-art--paper' : ''}`} {...backdropFade} />
      </AnimatePresence>
    </div>
  );
}
