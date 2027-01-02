import { useContext, useRef } from 'react';
import { m } from 'motion/react';
import { useFitText } from '../../logic/useFitText';
import { PageShownContext } from './pageContext';

/**
 * Positions a page's copy inside the open area of its artwork (zone values from
 * weddingData.js, or the side panel on landscape phones), auto-fits it to that space
 * and runs the staggered text reveal for its children (each time the page is turned to:
 * pages built ahead of time wait, hidden, see pageContext.js).
 * With `showOutline` (URL ?zones) the box is outlined to help tune placement. With `fill` the
 * content stretches to the zone's full height, so a page can spread its copy over the space.
 */
const GUTTER_LEFT = 'calc(var(--pk-safe-left, 0px) + var(--pk-hint-gutter, 0px))';
const GUTTER_RIGHT = 'calc(var(--pk-safe-right, 0px) + var(--pk-hint-gutter, 0px))';

export default function PatrikaTextZone({ zone, revealVariants, showOutline = false, fill = false, className = '', children }) {
  const zoneRef = useRef(null);
  const contentRef = useRef(null);
  const shown = useContext(PageShownContext);
  useFitText(zoneRef, contentRef);

  return (
    <m.div
      ref={zoneRef}
      // Centred by the content's auto margins, not justify-center: when the copy overflows
      // (data-fit="scroll") they fall to zero, so its top stays in view instead of being cut off.
      className={`pk-text-zone absolute flex flex-col items-center text-center ${showOutline ? 'pk-text-zone--debug' : ''}`}
      // The page runs under notches on phones: the copy never starts above the safe area, and
      // keeps clear of the edge arrows (and any notch beside them) on narrow screens.
      style={{
        top: `max(${zone.top}, var(--pk-safe-top, 0px))`,
        left: `max(${zone.left}, ${GUTTER_LEFT})`,
        width: `calc(min(${zone.left} + ${zone.width}, 100% - ${GUTTER_RIGHT}) - max(${zone.left}, ${GUTTER_LEFT}))`,
        height: zone.height,
      }}
      variants={revealVariants}
      initial="hidden"
      animate={shown ? 'visible' : 'hidden'}
    >
      <div ref={contentRef} data-fit-content className={`my-auto flex w-full shrink-0 flex-col items-center ${fill ? 'min-h-full' : ''} ${className}`}>
        {children}
      </div>
    </m.div>
  );
}
