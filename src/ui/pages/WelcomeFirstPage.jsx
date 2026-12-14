import { m } from 'motion/react';
import { motifSizes, textStyles } from '../../constants/theme';
import PatrikaArtwork from '../primitives/PatrikaArtwork';
import PatrikaTextZone from '../primitives/PatrikaTextZone';
import PatrikaText from '../primitives/PatrikaText';
import DiyaMotif from '../primitives/DiyaMotif';
import OrnamentDivider from '../primitives/OrnamentDivider';

/**
 * Page 0 — the landing patrika: a small जय जिनेन्द्र, "Groom weds Bride" on one line, one
 * line of welcome and the dates. There is no button: the edge arrow, a swipe or the arrow
 * keys turn the page, and leaving this page starts the music.
 */
export default function WelcomeFirstPage({ page, invocation, couple, welcome, reveal, flicker, showZones, priority, layoutZone, artworkPct, motionLevel }) {
  const [first, second] = couple.order.map((who) => couple[who].name);

  return (
    <>
      <PatrikaArtwork src={page.image} alt={page.imageAlt} priority={priority} widthPct={artworkPct} layers={page.layers} motionLevel={motionLevel} />
      <PatrikaTextZone zone={layoutZone ?? page.textZone} revealVariants={reveal.container} showOutline={showZones} className="gap-[calc(var(--pk-s)*1.1)]">
        <m.div variants={reveal.item} className="flex items-center justify-center gap-[calc(var(--pk-s)*1.2)]">
          <DiyaMotif size={motifSizes.diyaSmall} flicker={flicker} />
          <PatrikaText as="p" variant="invocationDevanagari" lang={invocation.lang} className="whitespace-nowrap">
            {invocation.devanagari}
          </PatrikaText>
          <DiyaMotif size={motifSizes.diyaSmall} flicker={flicker} />
        </m.div>

        {/* Groom weds Bride, side by side; it wraps around "weds" only on very narrow screens. */}
        <PatrikaText as="h1" variant="names" revealVariants={reveal.item} data-page-heading tabIndex={-1} className="flex flex-wrap items-baseline justify-center gap-x-[0.3em] rounded-lg px-2">
          <span className="whitespace-nowrap">{first}</span>
          <span style={textStyles.weds}>{welcome.joiner}</span>
          <span className="whitespace-nowrap">{second}</span>
        </PatrikaText>

        {welcome.message && (
          <PatrikaText variant="tagline" revealVariants={reveal.item} className="px-[calc(var(--pk-s)*2)]">
            {welcome.message}
          </PatrikaText>
        )}

        <OrnamentDivider revealVariants={reveal.item} />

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
      </PatrikaTextZone>
    </>
  );
}
