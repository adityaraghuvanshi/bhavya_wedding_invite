import { m } from 'motion/react';
import { textStyles } from '../../constants/theme';
import ringArt from '../../assets/patrika/loader-ring.webp';
import monogramArt from '../../assets/patrika/loader-monogram.webp';

/**
 * Curtain loader: the couple's monogram sits on a maroon curtain, its outer ring turning
 * clockwise while the first page arrives. When the page is ready the ring gives one quick
 * spin, the monogram fades, and the curtain opens from the middle onto the patrika.
 */
const CURTAIN = { duration: 1.1, ease: [0.76, 0, 0.24, 1], delay: 0.45 };
const panel = (side) => ({
  visible: { x: 0 },
  exit: { x: side === 'left' ? '-101%' : '101%', transition: CURTAIN },
});
const crest = {
  visible: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1.18, transition: { duration: 0.7, ease: [0.4, 0, 0.2, 1] } },
};
const ringSpin = {
  visible: { rotate: 0 },
  exit: { rotate: 160, transition: { duration: 0.9, ease: [0.3, 0, 0.2, 1] } },
};

export default function PatrikaLoader({ invocation }) {
  return (
    <m.div className="pk-loader" initial="visible" animate="visible" exit="exit">
      <m.div className="pk-curtain pk-curtain--left" variants={panel('left')} aria-hidden="true" />
      <m.div className="pk-curtain pk-curtain--right" variants={panel('right')} aria-hidden="true" />

      <m.div className="pk-loader__crest" variants={crest}>
        <div className="pk-loader__logo" aria-hidden="true">
          <m.div className="pk-loader__ring-wrap" variants={ringSpin}>
            <img src={ringArt} alt="" draggable={false} className="pk-loader__ring" />
          </m.div>
          <img src={monogramArt} alt="" draggable={false} className="pk-loader__monogram" />
        </div>
        <p lang={invocation.lang} style={textStyles.invocationDevanagari} className="pk-loader__text">
          {invocation.devanagari}
        </p>
        <p role="status" style={textStyles.loader} className="pk-loader__text pk-loader__text--small">
          Preparing your patrika…
        </p>
      </m.div>
    </m.div>
  );
}
