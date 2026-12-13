import { useMemo, useRef } from 'react';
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
import PageNavigation from './primitives/PageNavigation';
import PatrikaBackdrop from './primitives/PatrikaBackdrop';

/** One page of the deck; flags itself as leaving while its exit animation runs. */
function PageSlide({ variants, direction, label, position, total, children }) {
  const isPresent = useIsPresent();
  return (
    <m.div
      className="pk-page"
      custom={direction}
      variants={variants}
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
    </m.div>
  );
}

/**
 * The swipeable right-to-left patrika: a frame that matches the artwork's aspect ratio
 * (full-screen on phones, a framed card on iPad / desktop), page turns, ambient petals,
 * music toggle and accessible page navigation.
 */
export default function PatrikaDeck({ patrika }) {
  const { pages, nav, perf, audio, layout, showZones, enterPatrika, restart, invocation, couple, welcome, audioTitle } = patrika;
  const ambient = getAmbient(perf.motionLevel);
  const pageVariants = useMemo(() => getPageTurnVariants(perf.motionLevel), [perf.motionLevel]);
  const reveal = useMemo(() => ({ container: getTextRevealContainer(ambient), item: getTextRevealItem(ambient) }), [ambient]);
  const labels = useMemo(() => pages.map((p) => p.navLabel), [pages]);

  const drag = useDragFollow(perf.motionLevel, ambient.dragFollow);
  const swipe = useSwipeGesture({
    canNext: !nav.isLast,
    canPrev: !nav.isFirst,
    onNext: nav.goNext,
    onPrev: nav.goPrev,
    onDragMove: drag.follow,
    onDragEnd: drag.release,
  });

  const frameRef = useRef(null);
  usePageFocus(frameRef, nav.index);
  useArtworkTilt(frameRef, perf.motionLevel === 'full');

  const page = pages[nav.index];
  const shared = {
    reveal,
    flicker: ambient.diyaFlicker,
    showZones,
    priority: nav.index === 0,
    layoutZone: layout.spreadZone,
    artworkPct: layout.artworkPct,
    motionLevel: perf.motionLevel,
  };
  const { padding } = layout;

  return (
    <div className="pk-stage" style={{ padding: `${padding.top}px ${padding.right}px ${padding.bottom}px ${padding.left}px` }}>
      <PatrikaBackdrop image={page.image} enabled={!perf.lowEnd && perf.motionLevel !== 'none'} />

      {/* The card plus any controls placed outside it, centred together on screen. */}
      <div
        className={`pk-frame-wrap pk-frame-wrap--${layout.mode}`}
        style={{
          width: layout.boxW,
          height: layout.boxH,
          marginTop: layout.musicPos === 'above' ? layout.bands.music : 0,
          marginBottom: layout.navPos === 'below' ? layout.bands.nav : 0,
          '--pk-u': `${layout.typeUnit}px`,
          '--pk-art': `${layout.artworkPct}%`,
        }}
      >
        <section
          ref={frameRef}
          aria-roledescription="carousel"
          aria-label="Wedding patrika"
          className={`pk-frame ${layout.rounded ? 'pk-frame--card' : ''} ${layout.mode === 'spread' ? 'pk-frame--spread' : ''}`}
        >
          <div className="pk-swipe-surface" {...swipe}>
            <m.div className="absolute inset-0" style={{ x: drag.x }}>
              <AnimatePresence initial={false} custom={nav.direction}>
                <PageSlide key={page.id} variants={pageVariants} direction={nav.direction} label={page.navLabel} position={nav.index + 1} total={pages.length}>
                  {page.kind === 'welcome' && (
                    <WelcomeFirstPage page={page} invocation={invocation} couple={couple} welcome={welcome} onEnter={enterPatrika} {...shared} />
                  )}
                  {page.kind === 'ceremony' && <CeremonyPatrikaPage page={page} {...shared} />}
                  {page.kind === 'closing' && <ClosingPatrikaPage page={page} couple={couple} onRestart={restart} {...shared} />}
                </PageSlide>
              </AnimatePresence>
            </m.div>
          </div>

          <FlowerPetalLayer count={ambient.petals} />
        </section>

        <div className={`pk-toolbar pk-toolbar--${layout.musicPos}`}>
          <AudioControlButton
            isAvailable={audio.isAvailable}
            isPlaying={audio.isPlaying}
            isBlocked={audio.isBlocked}
            onToggle={audio.toggle}
            title={audioTitle}
          />
        </div>

        <PageNavigation
          labels={labels}
          index={nav.index}
          isFirst={nav.isFirst}
          isLast={nav.isLast}
          onPrev={nav.goPrev}
          onNext={nav.goNext}
          onGoTo={nav.goTo}
          placement={layout.navPos}
          compact={layout.navCompact}
        />
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {nav.announcement}
      </p>
    </div>
  );
}
