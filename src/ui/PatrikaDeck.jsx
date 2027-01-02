import { memo, startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSwipeGesture } from '../logic/useSwipeGesture';
import { usePageFocus } from '../logic/usePageFocus';
import { getAmbient } from '../animations/motionConfig';
import { getTextRevealContainer, getTextRevealItem } from '../animations/motifVariants';
import { usePageRail } from '../animations/usePageRail';
import { useArtworkTilt } from '../animations/useArtworkTilt';
import WelcomeFirstPage from './pages/WelcomeFirstPage';
import CeremonyPatrikaPage from './pages/CeremonyPatrikaPage';
import ClosingPatrikaPage from './pages/ClosingPatrikaPage';
import AudioControlButton from './primitives/AudioControlButton';
import PatrikaBackdrop from './primitives/PatrikaBackdrop';
import NextPageHint from './primitives/NextPageHint';
import { loadDiscoLights } from './primitives/discoLightsLoader';
import { coverFocus } from '../logic/coverFocus';
import { PageShownContext } from './primitives/pageContext';

/**
 * One page of the deck. Memoised: a page turn re-renders only the two pages whose state
 * changes (the one arriving and the one leaving), never the whole deck.
 * Pages either side of the current one are built but hidden from screen readers and the
 * keyboard (`inert`); the rail (animations/usePageRail) moves them into view.
 */
const PageContent = memo(function PageContent(props) {
  const { page } = props;
  return (
    <>
      {page.kind === 'welcome' && <WelcomeFirstPage {...props} />}
      {page.kind === 'ceremony' && <CeremonyPatrikaPage {...props} />}
      {page.kind === 'closing' && <ClosingPatrikaPage {...props} />}
    </>
  );
});

const DeckPage = memo(function DeckPage({ i, total, page, active, shown, pageRef, ...content }) {
  return (
    <div
      ref={pageRef(i)}
      className="pk-page"
      role="group"
      aria-roledescription="page"
      aria-label={`${i + 1} of ${total}: ${page.navLabel}`}
      aria-hidden={!active || undefined}
      inert={!active}
      data-page-active={active}
      style={page.paper ? { background: page.paper } : undefined}
    >
      <PageShownContext.Provider value={shown}>
        <PageContent page={page} priority={i === 0} {...content} />
      </PageShownContext.Provider>
      {/* Darkens this page while another page covers it during a turn. */}
      <div aria-hidden="true" className="pk-page__scrim" />
    </div>
  );
});

/** Idle time (or a short pause where the browser cannot say) before building the next neighbour. */
function whenIdle(fn) {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout: 400 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(fn, 120);
  return () => clearTimeout(id);
}

/**
 * The swipeable right-to-left patrika: full-screen on phones (a full-height page on wide
 * screens, see logic/useStageLayout), page turns, ambient petals and the music toggle.
 * There is no navigation bar: pages turn by swipe or mouse drag, ← / →, and the subtle
 * edge arrows; every turn is announced to screen readers.
 *
 * Smoothness: the current page and both its neighbours are always built, so a turn only
 * moves what is already drawn (see animations/usePageRail). The page after next is built
 * once a turn has finished and the phone is idle, never while a page is moving.
 */
const AUTOPLAY_MS = 3500;
const NEIGHBOUR_BUILD_DELAY_MS = 0; // straight after landing, while nothing moves (the deck re-renders then too)
const WELCOME_DWELL_MS = 5500; // the welcome page, once the curtain and petals are gone

export default function PatrikaDeck({ patrika }) {
  const { introDone, curtainOpen, pages, nav, perf, audio, layout, showZones, next, invocation, couple, welcome, live, audioTitle } = patrika;
  const ambient = getAmbient(perf.motionLevel);
  const reveal = useMemo(() => ({ container: getTextRevealContainer(ambient), item: getTextRevealItem(ambient) }), [ambient]);

  // `settled`: the page the deck last came to rest on. Its neighbours are the pages kept built.
  const [settled, setSettled] = useState(nav.index);
  const idle = useRef(null);
  const frameRef = useRef(null);
  const onSettled = useCallback((index) => {
    idle.current?.();
    // Build the page after next only once the phone is idle, no finger is on the pages, and
    // the page that just arrived has finished its own entrance (lights, words, cut-outs):
    // a build is the one thing that could make that entrance stutter.
    const build = () => {
      if (frameRef.current && 'turning' in frameRef.current.dataset) idle.current = whenIdle(build);
      else startTransition(() => setSettled(index));
    };
    const wait = setTimeout(() => {
      idle.current = whenIdle(build);
    }, NEIGHBOUR_BUILD_DELAY_MS);
    idle.current = () => clearTimeout(wait);
  }, []);
  useEffect(() => () => idle.current?.(), []);

  const rail = usePageRail({ index: nav.index, level: perf.motionLevel, rootRef: frameRef, onSettled, onTurnFrames: perf.reportTurnFrames });
  // Every turn starts the pages moving inside the tap or key press itself.
  const { listen } = nav;
  useLayoutEffect(() => listen(rail.turnTo), [listen, rail.turnTo]);
  // Words rise in as each page arrives on capable devices; elsewhere they are simply there
  // (no work at all when a page turns).
  const revealOnTurn = perf.motionLevel === 'full';

  // Auto-advance every few seconds until the guest touches the page; then a gentle
  // "swipe" hint shows that they can carry on by hand.
  const [autoplay, setAutoplay] = useState(true);
  const [swipeHint, setSwipeHint] = useState(false);
  const { goNext: autoNext } = nav;
  useEffect(() => {
    // Not while the loader is up; and the welcome page is given a little longer to be enjoyed.
    if (!autoplay || !introDone || nav.isLast || perf.motionLevel === 'none') return undefined;
    const timer = setTimeout(
      () => {
        if (!document.hidden) autoNext();
      },
      nav.index === 0 ? WELCOME_DWELL_MS : AUTOPLAY_MS,
    );
    return () => clearTimeout(timer);
  }, [autoplay, introDone, nav.index, nav.isLast, perf.motionLevel, autoNext]);
  const takeOver = useCallback(() => {
    setAutoplay((on) => {
      if (on) setSwipeHint(true);
      return false;
    });
  }, []);
  useEffect(() => {
    if (!swipeHint) return undefined;
    const timer = setTimeout(() => setSwipeHint(false), 4500);
    return () => clearTimeout(timer);
  }, [swipeHint]);

  const swipe = useSwipeGesture({
    canNext: !nav.isLast,
    canPrev: !nav.isFirst,
    onNext: next,
    onPrev: nav.goPrev,
    onDragMove: rail.drag,
    onDragEnd: rail.release,
  });

  // Fetch the (code-split) disco lights while their page is the current one or next door.
  useEffect(() => {
    if ([pages[nav.index - 1], pages[nav.index], pages[nav.index + 1]].some((p) => p?.disco)) loadDiscoLights();
  }, [pages, nav.index]);

  usePageFocus(frameRef, nav.index);
  // The 3D cut-outs follow the mouse / the phone's motion: on capable devices only.
  useArtworkTilt(frameRef, perf.motionLevel === 'full' && !perf.flat);

  // While the curtain loads, only the first page is built (its neighbours would take the
  // connection from it); they are built as soon as it is ready.
  const firstReady = patrika.loader.ready;
  const built = useMemo(() => {
    const set = new Set(firstReady ? [settled - 1, settled, settled + 1, nav.index] : [nav.index]);
    return [...set].filter((i) => i >= 0 && i < pages.length).sort((a, b) => a - b);
  }, [firstReady, settled, nav.index, pages.length]);

  const page = pages[nav.index];
  const fit = layout.fit;
  const focusOf = (p) => (fit === 'cover' && p.cropFocus != null ? p.cropFocus : coverFocus(p.subject, layout, p.aspect ?? patrika.loader.aspectRatio));
  const content = {
    reveal,
    flicker: ambient.diyaFlicker,
    showZones,
    layoutZone: layout.spreadZone,
    // Short screens (small phones): pages may use a roomier layout (see compactZone).
    compact: layout.boxH < 640,
    artworkPct: layout.artworkPct,
    motionLevel: perf.motionLevel,
    live,
    onGoTo: nav.goTo,
    invocation,
    couple,
    welcome,
  };
  const { safe } = layout;

  return (
    <div className="pk-stage">
      {layout.backdrop && (
        <PatrikaBackdrop image={page.kind === 'welcome' ? page.image : (page.preview ?? page.image)} paper={page.kind === 'welcome'} enabled={!perf.lowEnd && perf.motionLevel !== 'none'} />
      )}

      {/* The page (and the music button over it), centred on screen. */}
      <div
        className={`pk-frame-wrap pk-frame-wrap--${layout.mode}`}
        style={{
          width: layout.boxW,
          height: layout.boxH,
          '--pk-u': `${layout.typeUnit}px`,
          '--pk-art': `${layout.artworkPct}%`,
          '--pk-safe-top': `${safe.top}px`,
          '--pk-safe-right': `${safe.right}px`,
          '--pk-safe-left': `${safe.left ?? 0}px`,
        }}
      >
        <section
          onPointerDownCapture={takeOver}
          onKeyDownCapture={takeOver}
          ref={frameRef}
          aria-roledescription="carousel"
          aria-label="Wedding patrika"
          data-fit={layout.fit}
          className={`pk-frame ${layout.mode === 'spread' ? 'pk-frame--spread' : ''} ${page.kind === 'welcome' ? 'pk-frame--seamless' : ''}`}
        >
          <div className="pk-swipe-surface" {...swipe}>
            {built.map((i) => (
              <DeckPage
                key={pages[i].id}
                i={i}
                total={pages.length}
                page={pages[i]}
                active={i === nav.index}
                // Pages in motion keep their words; the others are reset, so their words rise
                // in again each time they are turned to.
                shown={curtainOpen && (!revealOnTurn || (i >= Math.min(settled, nav.index) && i <= Math.max(settled, nav.index)))}
                pageRef={rail.pageRef}
                focus={focusOf(pages[i])}
                {...content}
              />
            ))}
          </div>

        </section>

        {swipeHint && !nav.isLast && (
          <div className="pk-swipe-hint" aria-hidden="true">
            <span>Swipe</span>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 12H5" />
              <path d="M11 6l-6 6 6 6" />
            </svg>
          </div>
        )}

        {!nav.isFirst && <NextPageHint direction="prev" onClick={nav.goPrev} />}
        {!nav.isLast && <NextPageHint direction="next" onClick={next} />}

        <div className={`pk-toolbar pk-toolbar--${layout.musicPos}`}>
          <AudioControlButton
            isAvailable={audio.isAvailable}
            isPlaying={audio.isPlaying}
            isBlocked={audio.isBlocked || audio.status === 'ready'}
            onToggle={audio.toggle}
            title={audioTitle}
          />
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {nav.announcement}
      </p>
    </div>
  );
}
