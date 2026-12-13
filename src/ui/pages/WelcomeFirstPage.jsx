import { m } from 'motion/react';
import { motifSizes, textStyles } from '../../constants/theme';
import PatrikaArtwork from '../primitives/PatrikaArtwork';
import PatrikaTextZone from '../primitives/PatrikaTextZone';
import PatrikaText from '../primitives/PatrikaText';
import DiyaMotif from '../primitives/DiyaMotif';
import OrnamentDivider from '../primitives/OrnamentDivider';

/**
 * Page 0 — the landing patrika: Jai Jinendra, the couple's names, a welcoming thought,
 * and the "Enter Patrika" button that unlocks music and turns to the first ceremony.
 */
export default function WelcomeFirstPage({ page, invocation, couple, welcome, onEnter, reveal, flicker, showZones, priority, layoutZone, artworkPct, motionLevel }) {
  const [first, second] = couple.order.map((who) => couple[who].name);

  return (
    <>
      <PatrikaArtwork src={page.image} alt={page.imageAlt} priority={priority} widthPct={artworkPct} layers={page.layers} motionLevel={motionLevel} />
      <PatrikaTextZone zone={layoutZone ?? page.textZone} revealVariants={reveal.container} showOutline={showZones} className="gap-[calc(var(--pk-s)*1.1)]">
        <PatrikaText variant="invocationDevanagari" lang={invocation.lang} revealVariants={reveal.item}>
          {invocation.devanagari}
        </PatrikaText>

        <m.div variants={reveal.item} className="flex max-w-full items-center justify-center gap-[calc(var(--pk-s)*2)] px-[calc(var(--pk-s)*3.1)]">
          <DiyaMotif size={motifSizes.diyaInline} flicker={flicker} />
          <PatrikaText as="p" variant="invocation" className="whitespace-nowrap">
            {invocation.latin}
          </PatrikaText>
          <DiyaMotif size={motifSizes.diyaInline} flicker={flicker} />
        </m.div>

        <PatrikaText variant="kicker" revealVariants={reveal.item} className="max-w-[90%]">
          {welcome.kicker}
        </PatrikaText>

        <PatrikaText as="h1" variant="names" revealVariants={reveal.item} data-page-heading tabIndex={-1} className="flex flex-col items-center rounded-lg px-2">
          <span>{first}</span>
          <span style={textStyles.ampersand}>{couple.joiner}</span>
          <span>{second}</span>
        </PatrikaText>

        {welcome.datesLine?.length > 0 && (
          <PatrikaText variant="scheduleDate" revealVariants={reveal.item} className="flex flex-wrap justify-center gap-x-[0.4em]">
            {welcome.datesLine.map((part, i) => (
              <span key={part} className="whitespace-nowrap">
                {i > 0 && <span aria-hidden="true">· </span>}
                {part}
              </span>
            ))}
          </PatrikaText>
        )}

        <OrnamentDivider revealVariants={reveal.item} />

        <PatrikaText variant="body" revealVariants={reveal.item}>
          {welcome.message}
        </PatrikaText>

        <PatrikaText variant="hint" revealVariants={reveal.item}>
          {welcome.swipeHint}
        </PatrikaText>

        <m.button type="button" variants={reveal.item} className="pk-button" style={textStyles.button} onClick={onEnter}>
          {welcome.enterLabel}
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h13M13 6l6 6-6 6" />
          </svg>
        </m.button>
      </PatrikaTextZone>
    </>
  );
}
