import { m } from 'motion/react';
import { textStyles } from '../../constants/theme';
import PatrikaArtwork from '../primitives/PatrikaArtwork';
import PatrikaTextZone from '../primitives/PatrikaTextZone';
import PatrikaText from '../primitives/PatrikaText';
import OrnamentDivider from '../primitives/OrnamentDivider';

/**
 * Last page: a warm closing invitation with the couple's names, a sign-off from both
 * families and a button back to the welcome page.
 */
export default function ClosingPatrikaPage({ page, couple, onRestart, reveal, flicker, showZones, priority, layoutZone, artworkPct, motionLevel }) {
  const [first, second] = couple.order.map((who) => couple[who].name);

  return (
    <>
      <PatrikaArtwork src={page.image} alt={page.imageAlt} priority={priority} widthPct={artworkPct} layers={page.layers} motionLevel={motionLevel} />
      <PatrikaTextZone zone={layoutZone ?? page.textZone} revealVariants={reveal.container} showOutline={showZones} className="gap-[calc(var(--pk-s)*1.2)]">
        <m.h2 variants={reveal.item} data-page-heading tabIndex={-1} className="flex flex-col items-center rounded-lg px-2">
          {page.titleDevanagari && (
            <PatrikaText as="span" variant="eventTitleDevanagari" lang="hi">
              {page.titleDevanagari}
            </PatrikaText>
          )}
          <PatrikaText as="span" variant="eventTitle">
            {page.title}
          </PatrikaText>
        </m.h2>

        <OrnamentDivider revealVariants={reveal.item} withDiyas flicker={flicker} />

        <PatrikaText variant="body" revealVariants={reveal.item}>
          {page.message}
        </PatrikaText>

        {/* Each name stays on one line; the pair wraps around the joiner if the screen is narrow. */}
        <PatrikaText variant="namesInline" revealVariants={reveal.item} className="flex flex-wrap items-baseline justify-center gap-x-[0.3em]">
          <span className="whitespace-nowrap">{first}</span>
          <span>{couple.joiner}</span>
          <span className="whitespace-nowrap">{second}</span>
        </PatrikaText>

        <PatrikaText variant="hint" revealVariants={reveal.item}>
          {page.signOff}
        </PatrikaText>

        <m.button type="button" variants={reveal.item} className="pk-button" style={textStyles.button} onClick={onRestart}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H6M11 6l-6 6 6 6" />
          </svg>
          {page.restartLabel}
        </m.button>
      </PatrikaTextZone>
    </>
  );
}
