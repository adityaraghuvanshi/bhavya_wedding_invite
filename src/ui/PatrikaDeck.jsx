import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, m, useIsPresent } from 'motion/react';
import { useSwipeGesture } from '../logic/useSwipeGesture';
import { usePageFocus } from '../logic/usePageFocus';
import { getAmbient } from '../animations/motionConfig';
import { getPageTurnVariants } from '../animations/pageTurnVariants';
import { getTextRevealContainer, getTextRevealItem } from '../animations/motifVariants';
import { useDragFollow } from '../animations/useDragFollow';
import { useArtworkTilt } from '../animations/useArtworkTilt';
import WelcomeFirstPage from './pages/WelcomeFirstPage';
import CeremonyPatrikaPage from './pages/CeremonyPatrikaPage';
import ClosingPatrikaPage from './pages/ClosingPatrikaPage';
import FlowerPetalLayer from './primitives/FlowerPetalLayer';
import AudioControlButton from './primitives/AudioControlButton';
import PatrikaBackdrop from './primitives/PatrikaBackdrop';
import NextPageHint from './primitives/NextPageHint';
import { loadDiscoLights } from './primitives/discoLightsLoader';
import { coverFocus } from '../logic/coverFocus';

/** One page of the deck; flags itself as leaving while its exit animation runs. */
function PageSlide({ variants, direction, label, position, total, children }) {
  const isPresent = useIsPresent();
  return (
    <m.div
      className="pk-page"
      custom={direction}
      variants={variants.page}
      initial="enter"
      animate="center"
      exit="exit"
      role="group"
      aria-roledescription="page"
      aria-label={`${position} of ${total}: ${label}`}
      aria-hidden={!isPresent || undefined}
      data-page-active={isPresent}
    >
      {children}
      {/* Darkens this page while another page covers it during a turn. */}
      <m.div aria-hidden="true" className="pk-page__scrim" custom={direction} variants={variants.scrim} />
    </m.div>
  );
}

/**
 * The swipeable right-to-left patrika: full-screen on phones (a full-height page on wide
 * screens, see logic/useStageLayout), page turns, ambient petals and the music toggle.
 * There is no navigation bar: pages turn by swipe or mouse drag, ← / →, the Enter button
 * and a subtle next-page arrow; every turn is announced to screen readers.
 */
export default function PatrikaDeck({ patrika }) {
  const { pages, nav, perf, audio, layout, showZones, next, invocation, couple, welcome, live, audioTitle } = patrika;
  const ambient = getAmbient(perf.motionLevel);
  const pageVariants = useMemo(() => getPageTurnVariants(perf.motionLevel), [perf.motionLevel]);
  const reveal = useMemo(() => ({ container: getTextRevealContainer(ambient), item: getTextRevealItem(ambient) }), [ambient]);

  const drag = useDragFollow(perf.motionLevel, ambient.dragFollow);
  const swipe = useSwipeGesture({
    canNext: !nav.isLast,
    canPrev: !nav.isFirst,
    onNext: next,
    onPrev: nav.goPrev,
    onDragMove: drag.follow,
    onDragEnd: drag.release,
  });

  // Fetch the (code-split) disco lights while their page is the current one or next door.
  useEffect(() => {
    if ([pages[nav.index - 1], pages[nav.index], pages[nav.index + 1]].some((p) => p?.disco)) loadDiscoLights();
  }, [pages, nav.index]);

  const frameRef = useRef(null);
  usePageFocus(frameRef, nav.index);
  useArtworkTilt(frameRef, perf.motionLevel !== 'none' && !perf.flat);

  const page = pages[nav.index];
  const shared = {
    reveal,
    flicker: ambient.diyaFlicker,
    showZones,
    priority: nav.index === 0,
    layoutZone: layout.spreadZone,
    artworkPct: layout.artworkPct,
    motionLevel: perf.motionLevel,
    // Phones: where to crop this page's artwork so its couple stays whole.
    focus: layout.fit === 'cover' && page.cropFocus != null ? page.cropFocus : coverFocus(page.subject, layout, page.aspect ?? patrika.loader.aspectRatio),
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
        }}
      >
        <section
          ref={frameRef}
          aria-roledescription="carousel"
          aria-label="Wedding patrika"
          data-fit={layout.fit}
          className={`pk-frame ${layout.mode === 'spread' ? 'pk-frame--spread' : ''} ${page.kind === 'welcome' ? 'pk-frame--seamless' : ''}`}
        >
          <div className="pk-swipe-surface" {...swipe}>
            <m.div className="absolute inset-0" style={{ x: drag.x }}>
              <AnimatePresence initial={false} custom={nav.direction}>
                <PageSlide key={page.id} variants={pageVariants} direction={nav.direction} label={page.navLabel} position={nav.index + 1} total={pages.length}>
                  {page.kind === 'welcome' && (
                    <WelcomeFirstPage page={page} invocation={invocation} couple={couple} welcome={welcome} live={live} onGoTo={nav.goTo} {...shared} />
                  )}
                  {page.kind === 'ceremony' && <CeremonyPatrikaPage page={page} live={live} {...shared} />}
                  {page.kind === 'closing' && <ClosingPatrikaPage page={page} couple={couple} {...shared} />}
                </PageSlide>
              </AnimatePresence>
            </m.div>
          </div>

          <FlowerPetalLayer count={ambient.petals} />
        </section>

        {!nav.isFirst && <NextPageHint direction="prev" onClick={nav.goPrev} />}
        {!nav.isLast && <NextPageHint direction="next" onClick={next} />}

        <div className={`pk-toolbar pk-toolbar--${layout.musicPos}`}>
          <AudioControlButton
            isAvailable={audio.isAvailable}
            isPlaying={audio.isPlaying}
            isBlocked={audio.isBlocked}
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
