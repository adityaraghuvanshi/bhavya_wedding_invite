import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePresence } from 'motion/react';
import PetalFall from './PetalFall';
import drapeLeftArt from '../../assets/patrika/curtain/drape-left.webp';
import drapeRightArt from '../../assets/patrika/curtain/drape-right.webp';
import valanceLeft from '../../assets/patrika/curtain/valance-left.webp';
import valanceMid from '../../assets/patrika/curtain/valance-mid.webp';
import valanceRight from '../../assets/patrika/curtain/valance-right.webp';
import panelArt from '../../assets/patrika/curtain/panel.webp';
import ringArt from '../../assets/patrika/loader-ring.webp';
import monogramArt from '../../assets/patrika/loader-monogram.webp';

/**
 * Curtain loader.
 *
 * While the first page arrives, a closed velvet curtain hangs under its valance with the
 * couple's monogram on it (the outer ring turns). When the page is ready the monogram lifts
 * away and the curtain is drawn aside; as it gathers it becomes the tied-back drapes of the
 * supplied artwork (valance on top, a drape at each side). That open curtain holds while
 * petals and flowers pour from the top of the screen, then the drapes slide out, the valance
 * rises, and the loader leaves onto the welcome page.
 *
 * Every movement is a Web Animation on `transform` or `opacity` only, started together
 * from one moment, so the browser's compositor plays it: it stays smooth and exactly in step
 * even while the phone is busy (decoding the page, running React). The timeline (seconds):
 *
 *   0.00  monogram lifts away (0.8)         0.60  petals start falling
 *   0.45–2.00  curtain gathers               1.50–2.20  gathered velvet becomes the drapes
 *   2.20–3.60  open curtain holds            3.60–4.80  drapes slide out, valance rises
 */
const TIMELINE = { total: 4.8, gatherFrom: 0.45, gatherTo: 2.0, swapFrom: 1.5, swapTo: 2.2, holdTo: 3.6, valanceFrom: 3.5, petalsAt: 0.6 };

const EASE = {
  gather: 'cubic-bezier(0.62, 0, 0.22, 1)',
  swap: 'cubic-bezier(0.45, 0, 0.55, 1)',
  leave: 'cubic-bezier(0.55, 0, 0.8, 0.4)',
  lift: 'cubic-bezier(0.4, 0, 0.2, 1)',
};
const off = (seconds) => seconds / TIMELINE.total;

/**
 * The valance is built from three pieces (left end, a swag that repeats, right end) so it
 * spans any screen at its true proportions: as many swags as fit, the height nudged so the
 * whole thing meets both edges exactly. Piece sizes are those of the artwork files (px).
 */
const V = { h: 570, left: 369, mid: 385, right: 377, overlap: 3 };
const DRAPE = { leftAspect: 3.709, rightAspect: 3.324 }; // height ÷ width of the two drape files

function curtainSize(width, height) {
  const target = Math.min(height * 0.25, width * 0.52);
  const swags = Math.max(1, Math.round(((width / target) * V.h - (V.left + V.right)) / V.mid));
  const h = Math.min(Math.max(width / ((V.left + V.right + swags * V.mid) / V.h), target * 0.8), target * 1.25);
  // The tied-back drapes: equal heights, each as wide as its artwork needs.
  const drapeH = Math.min(height * 0.97, width * 1.33);
  const panelW = width * 0.506;
  return {
    swags,
    h,
    drapeH,
    squeezeLeft: Math.min(drapeH / DRAPE.leftAspect / panelW, 0.95),
    squeezeRight: Math.min(drapeH / DRAPE.rightAspect / panelW, 0.95),
  };
}

function useCurtainSize() {
  const [size, setSize] = useState(() => curtainSize(window.innerWidth, window.innerHeight));
  useEffect(() => {
    const onResize = () => setSize(curtainSize(window.innerWidth, window.innerHeight));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

/** True once the curtain's pictures are decoded, so the curtain never builds up piece by piece. */
function useCurtainReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const load = (src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.onload = img.onerror = resolve;
        img.src = src;
        img.decode?.().then(resolve, resolve);
      });
    Promise.all([valanceLeft, valanceMid, valanceRight, panelArt, drapeLeftArt, drapeRightArt, ringArt, monogramArt].map(load)).then(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, []);
  return ready;
}

/** One Web Animation: keyframes as [offsetInSeconds, value, easingToNext?], over the whole timeline. */
function timelineAnimation(el, property, stops) {
  const frames = stops.map(([seconds, value, easing]) => ({ offset: off(seconds), [property]: value, ...(easing ? { easing } : {}) }));
  return el.animate(frames, { duration: TIMELINE.total * 1000, fill: 'forwards', easing: 'linear' });
}

export default function PatrikaLoader({ level = 'full' }) {
  const curtainReady = useCurtainReady();
  const { swags, h, drapeH, squeezeLeft, squeezeRight } = useCurtainSize();
  const lap = (V.overlap * h) / V.h;
  const [isPresent, safeToRemove] = usePresence();

  const root = useRef(null);
  const panelL = useRef(null);
  const panelR = useRef(null);
  const drapeL = useRef(null);
  const drapeR = useRef(null);
  const valance = useRef(null);
  const crest = useRef(null);
  const back = useRef(null);
  const running = useRef([]);
  const latest = useRef({ safeToRemove, squeezeLeft, squeezeRight });
  useLayoutEffect(() => {
    latest.current = { safeToRemove, squeezeLeft, squeezeRight };
  });

  /** The leaving sequence: starts the moment the page is ready. */
  const leave = useCallback(() => {
    const { safeToRemove: done, squeezeLeft: sl, squeezeRight: sr } = latest.current;
    const T = TIMELINE;
    const finish = () => done?.();
    if (level === 'none' || !panelL.current) {
      const fade = root.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
      (fade?.finished ?? Promise.resolve()).then(finish, finish);
      return;
    }
    const list = [];
    const panel = (el, squeeze) => {
      list.push(
        timelineAnimation(el, 'transform', [
          [0, 'scaleX(1)', 'linear'],
          [T.gatherFrom, 'scaleX(1)', EASE.gather],
          [T.gatherTo, `scaleX(${squeeze})`, 'linear'],
          [T.total, `scaleX(${squeeze})`],
        ]),
        timelineAnimation(el, 'opacity', [
          [0, 1, 'linear'],
          [T.swapFrom, 1, EASE.swap],
          [T.swapTo, 0, 'linear'],
          [T.total, 0],
        ]),
      );
    };
    panel(panelL.current, sl);
    panel(panelR.current, sr);
    const drape = (el, out) => {
      list.push(
        timelineAnimation(el, 'opacity', [
          [0, 0, 'linear'],
          [T.swapFrom, 0, EASE.swap],
          [T.swapTo, 1, 'linear'],
          [T.total, 1],
        ]),
        timelineAnimation(el, 'transform', [
          [0, 'translateX(0)', 'linear'],
          [T.swapTo, 'translateX(0)', 'linear'],
          [T.holdTo, 'translateX(0)', EASE.leave],
          [T.total, `translateX(${out})`],
        ]),
      );
    };
    drape(drapeL.current, '-118%');
    drape(drapeR.current, '118%');
    list.push(
      timelineAnimation(valance.current, 'transform', [
        [0, 'translateY(0)', 'linear'],
        [T.valanceFrom, 'translateY(0)', EASE.leave],
        [T.total, 'translateY(-112%)'],
      ]),
      crest.current.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 800, easing: EASE.lift, fill: 'forwards' }),
      back.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'linear', fill: 'forwards' }),
    );
    running.current = list;
    root.current?.setAttribute('data-leaving', '');
    // The loader may go once the whole sequence has played (the petals hold it just as long).
    Promise.all(list.map((a) => a.finished)).then(finish, finish);
  }, [level]);

  useEffect(() => {
    if (!isPresent) leave();
  }, [isPresent, leave]);
  useEffect(() => () => running.current.forEach((a) => a.cancel()), []);

  if (level === 'none') {
    return (
      <div ref={root} className="pk-loader pk-loader--plain" role="status" aria-label="Opening the patrika">
        <img src={monogramArt} alt="" draggable={false} className="pk-cur-plain-logo" />
      </div>
    );
  }
  return (
    <div ref={root} className="pk-loader" role="status" aria-label="Opening the patrika" data-ready={curtainReady || undefined}>
      <div ref={back} className="pk-cur-back" aria-hidden="true" />
      <div className="pk-cur-stage" aria-hidden="true">
        <div ref={panelL} className="pk-cur-panel pk-cur-panel--left" style={{ backgroundImage: `url(${panelArt})` }}>
          <span className="pk-cur-trim" />
        </div>
        <div ref={panelR} className="pk-cur-panel pk-cur-panel--right" style={{ backgroundImage: `url(${panelArt})` }}>
          <span className="pk-cur-trim" />
        </div>

        <img ref={drapeL} className="pk-cur-drape pk-cur-drape--left" src={drapeLeftArt} alt="" draggable={false} decoding="async" style={{ height: drapeH }} />
        <img ref={drapeR} className="pk-cur-drape pk-cur-drape--right" src={drapeRightArt} alt="" draggable={false} decoding="async" style={{ height: drapeH }} />

        <div className="pk-cur-valance-wrap">
          <div ref={valance} className="pk-cur-valance" style={{ height: h }}>
            <img src={valanceLeft} alt="" draggable={false} decoding="async" style={{ height: h }} />
            {Array.from({ length: swags }, (_, i) => (
              <img key={i} src={valanceMid} alt="" draggable={false} decoding="async" style={{ height: h, marginLeft: -lap }} />
            ))}
            <img src={valanceRight} alt="" draggable={false} decoding="async" style={{ height: h, marginLeft: -lap }} />
          </div>
        </div>

        <div ref={crest} className="pk-cur-crest">
          <div className="pk-cur-logo">
            <span className="pk-cur-logo__glow" />
            <img src={ringArt} alt="" draggable={false} className="pk-cur-logo__ring" />
            <img src={monogramArt} alt="" draggable={false} className="pk-cur-logo__mono" />
          </div>
        </div>
      </div>

      <PetalFall level={level} startDelay={TIMELINE.petalsAt} />
    </div>
  );
}
