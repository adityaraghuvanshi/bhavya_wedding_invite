import { m } from 'motion/react';
import PetalFall from './PetalFall';
import valanceArt from '../../assets/patrika/curtain/valance.webp';
import panelArt from '../../assets/patrika/curtain/panel.webp';
import ringArt from '../../assets/patrika/loader-ring.webp';
import monogramArt from '../../assets/patrika/loader-monogram.webp';

/**
 * Curtain loader. While the first page arrives, a closed velvet curtain hangs under its
 * valance with the couple's monogram (outer ring turning) on it. When the page is ready the
 * monogram lifts away, the curtain is drawn aside and gathers at the edges, then slides off
 * as the valance rises; petals and flowers pour from the top of the screen meanwhile and the
 * loader leaves only when the last one has fallen, onto the welcome page.
 *
 *   0.0 s  monogram lifts            1.0–2.7 s  curtain gathers, then slides off
 *   0.5 s  petals start falling      2.1–3.1 s  valance rises
 */
const OPEN_DELAY = 0.45;
const GATHER = {
  duration: 2.5,
  delay: OPEN_DELAY,
  times: [0, 0.62, 1],
  ease: [
    [0.62, 0, 0.22, 1],
    [0.55, 0, 0.85, 0.45],
  ],
};
const panel = (side) => {
  const out = side === 'left' ? '-112%' : '112%';
  return {
    visible: { x: 0, scaleX: 1 },
    exit: { x: [0, 0, out], scaleX: [1, 0.3, 0.3], transition: GATHER },
  };
};
const valance = {
  visible: { y: 0 },
  exit: { y: '-110%', transition: { duration: 1.0, delay: 1.7, ease: [0.55, 0, 0.8, 0.4] } },
};
const crest = {
  visible: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1.2, transition: { duration: 0.8, ease: [0.4, 0, 0.2, 1] } },
};
const reduced = {
  visible: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0.4 } },
};

export default function PatrikaLoader({ level = 'full' }) {
  if (level === 'none') {
    return (
      <m.div className="pk-loader pk-loader--plain" variants={reduced} initial="visible" animate="visible" exit="exit">
        <img src={monogramArt} alt="" draggable={false} className="pk-cur-plain-logo" />
      </m.div>
    );
  }
  return (
    <m.div className="pk-loader" initial="visible" animate="visible" exit="exit" role="status" aria-label="Opening the patrika">
      <m.div className="pk-cur-panel pk-cur-panel--left" variants={panel('left')} style={{ backgroundImage: `url(${panelArt})` }} aria-hidden="true">
        <span className="pk-cur-trim" />
      </m.div>
      <m.div className="pk-cur-panel pk-cur-panel--right" variants={panel('right')} style={{ backgroundImage: `url(${panelArt})` }} aria-hidden="true">
        <span className="pk-cur-trim" />
      </m.div>
      <div className="pk-cur-valance-wrap" aria-hidden="true">
        <m.img className="pk-cur-valance" src={valanceArt} alt="" draggable={false} variants={valance} />
      </div>

      <m.div className="pk-cur-crest" variants={crest} aria-hidden="true">
        <div className="pk-cur-logo">
          <img src={ringArt} alt="" draggable={false} className="pk-cur-logo__ring" />
          <img src={monogramArt} alt="" draggable={false} className="pk-cur-logo__mono" />
        </div>
      </m.div>

      <PetalFall level={level} />
    </m.div>
  );
}
