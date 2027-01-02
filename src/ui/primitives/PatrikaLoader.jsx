import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePresence } from 'motion/react';
import PetalFall from './PetalFall';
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
 * couple's monogram on it (the outer ring turns; the lettering stays still). When the page
 * is ready the monogram lifts away, the curtain is drawn aside, gathers at the edges and
 * slides off, with the valance splitting in the middle and travelling with the two halves. Petals and flowers pour from the top of the screen
 * meanwhile, and the loader leaves onto the welcome page once the last one has fallen.
 *
 * Every movement is a Web Animation on `transform` or `opacity` only, started together
 * from one moment, so the browser's compositor plays it: it stays smooth and exactly in step
 * even while the phone is busy (decoding the page, running React). The timeline (seconds):
 *
 *   0.00  monogram lifts away (0.8)         0.50  petals start falling
 *   0.45–1.70  curtain gathers               1.70–2.60  curtain slides off
 *   (the valance halves move in step with the curtain)   3.70  last petal has landed
 *   (the shower ends with the loader, never after it)
 */
const TIMELINE = { total: 3.8, gatherFrom: 0.45, gatherTo: 1.7, slideTo: 2.6, petalsAt: 0.5 };

// The curtain halves gather to 30% of their width; the valance halves travel with them.
const GATHER_SCALE = 0.3;
const PANEL_FRACTION = 0.506; // each half's width as a share of the screen

const EASE = {
  gather: 'cubic-bezier(0.62, 0, 0.22, 1)',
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

function curtainSize(width, height) {
  const target = Math.min(height * 0.25, width * 0.52);
  const swags = Math.max(1, Math.round(((width / target) * V.h - (V.left + V.right)) / V.mid));
  const h = Math.min(Math.max(width / ((V.left + V.right + swags * V.mid) / V.h), target * 0.8), target * 1.25);
  return { swags, h };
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
    Promise.all([valanceLeft, valanceMid, valanceRight, panelArt, ringArt, monogramArt].map(load)).then(() => !cancelled && setReady(true));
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

/** How long the closed curtain is seen, at least, once it has appeared. */
const CLOSED_HOLD_MS = 1600;

export default function PatrikaLoader({ level = 'full', onOpen }) {
  const curtainReady = useCurtainReady();
  const { swags, h } = useCurtainSize();
  const lap = (V.overlap * h) / V.h;
  const [isPresent, safeToRemove] = usePresence();

  const root = useRef(null);
  const panelL = useRef(null);
  const panelR = useRef(null);
  const valanceL = useRef(null);
  const valanceR = useRef(null);
  const crest = useRef(null);
  const back = useRef(null);
  const running = useRef([]);
  const latest = useRef({ safeToRemove, onOpen });
  useLayoutEffect(() => {
    latest.current = { safeToRemove, onOpen };
  });
  // Take over from the curtain index.html drew before any code had loaded (same look).
  useLayoutEffect(() => {
    document.getElementById('pk-boot')?.remove();
  }, []);
  // When the curtain became visible: it stays closed long enough to be seen.
  const shownAt = useRef(null);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    if (curtainReady && shownAt.current === null) shownAt.current = performance.now();
    // (the velvet itself is drawn at once; its texture, valance and monogram fade in when ready)
  }, [curtainReady]);

  /** The leaving sequence: starts the moment the page is ready. */
  const leave = useCallback(() => {
    const { safeToRemove: done } = latest.current;
    const T = TIMELINE;
    const finish = () => done?.();
    if (level === 'none' || !panelL.current) {
      const fade = root.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
      (fade?.finished ?? Promise.resolve()).then(finish, finish);
      return;
    }
    const list = [];
    // Each half gathers toward its own edge (squeezing the folds together), then slides off.
    const panel = (el, out) => {
      list.push(
        timelineAnimation(el, 'transform', [
          [0, 'translateX(0) scaleX(1)', 'linear'],
          [T.gatherFrom, 'translateX(0) scaleX(1)', EASE.gather],
          [T.gatherTo, `translateX(0) scaleX(${GATHER_SCALE})`, EASE.leave],
          [T.slideTo, `translateX(${out}) scaleX(${GATHER_SCALE})`, 'linear'],
          [T.total, `translateX(${out}) scaleX(${GATHER_SCALE})`],
        ]),
      );
    };
    panel(panelL.current, '-112%');
    panel(panelR.current, '112%');
    // The valance splits down the middle; each half gathers and slides exactly with its curtain.
    const gatherDistance = PANEL_FRACTION * (1 - GATHER_SCALE) * 100; // % of the screen
    const slideDistance = gatherDistance + PANEL_FRACTION * 112; // the panels slide 112% of their own width
    const valanceHalf = (el, sign) => {
      list.push(
        timelineAnimation(el, 'transform', [
          [0, 'translateX(0)', 'linear'],
          [T.gatherFrom, 'translateX(0)', EASE.gather],
          [T.gatherTo, `translateX(${sign * gatherDistance}%)`, EASE.leave],
          [T.slideTo, `translateX(${sign * slideDistance}%)`, 'linear'],
          [T.total, `translateX(${sign * slideDistance}%)`],
        ]),
      );
    };
    valanceHalf(valanceL.current, -1);
    valanceHalf(valanceR.current, 1);
    list.push(
      crest.current.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 800, easing: EASE.lift, fill: 'forwards' }),
      back.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'linear', fill: 'forwards' }),
    );
    running.current = list;
    root.current?.setAttribute('data-leaving', '');
    // The loader may go once the whole sequence has played (the petals hold it just as long).
    Promise.all(list.map((a) => a.finished)).then(finish, finish);
  }, [level]);

  useEffect(() => {
    if (isPresent || opening) return undefined;
    // The finished curtain (velvet, valance, monogram) is always seen closed for a moment
    // before it opens; if its pictures are slow, wait for them, but never more than 3 s.
    const wait = curtainReady ? Math.max(0, shownAt.current + CLOSED_HOLD_MS - performance.now()) : 3000;
    const timer = setTimeout(() => {
      latest.current.onOpen?.();
      setOpening(true);
      leave();
    }, wait);
    return () => clearTimeout(timer);
  }, [isPresent, curtainReady, opening, leave]);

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
        <div ref={panelL} className="pk-cur-panel pk-cur-panel--left">
          <span className="pk-cur-tex" style={{ backgroundImage: `url(${panelArt})` }} />
          <span className="pk-cur-trim" />
        </div>
        <div ref={panelR} className="pk-cur-panel pk-cur-panel--right">
          <span className="pk-cur-tex" style={{ backgroundImage: `url(${panelArt})` }} />
          <span className="pk-cur-trim" />
        </div>

        <div className="pk-cur-valance-wrap">
          {[
            { ref: valanceL, side: 'left', clip: 'inset(0 calc(50% - 0.5px) 0 0)' },
            { ref: valanceR, side: 'right', clip: 'inset(0 0 0 calc(50% - 0.5px))' },
          ].map(({ ref, side, clip }) => (
            <div key={side} ref={ref} className="pk-cur-valance" style={{ height: h, clipPath: clip }}>
              <img src={valanceLeft} alt="" draggable={false} decoding="async" style={{ height: h }} />
              {Array.from({ length: swags }, (_, i) => (
                <img key={i} src={valanceMid} alt="" draggable={false} decoding="async" style={{ height: h, marginLeft: -lap }} />
              ))}
              <img src={valanceRight} alt="" draggable={false} decoding="async" style={{ height: h, marginLeft: -lap }} />
            </div>
          ))}
        </div>

        <div ref={crest} className="pk-cur-crest">
          <div className="pk-cur-logo">
            <span className="pk-cur-logo__glow" />
            <span className="pk-cur-logo__plate" />
            <img src={ringArt} alt="" draggable={false} className="pk-cur-logo__ring" />
            <img src={monogramArt} alt="" draggable={false} className="pk-cur-logo__mono" />
          </div>
        </div>
      </div>

      <PetalFall level={level} startDelay={TIMELINE.petalsAt} go={opening} />
    </div>
  );
}
