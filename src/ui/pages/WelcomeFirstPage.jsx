import { m } from 'motion/react';
import { motifSizes, textStyles } from '../../constants/theme';
import PatrikaArtwork from '../primitives/PatrikaArtwork';
import PatrikaTextZone from '../primitives/PatrikaTextZone';
import PatrikaText from '../primitives/PatrikaText';
import DiyaMotif from '../primitives/DiyaMotif';
import OrnamentDivider from '../primitives/OrnamentDivider';
import LiveTag from '../primitives/LiveTag';
import ringArt from '../../assets/patrika/logo-ring-dark.webp';
import monogramArt from '../../assets/patrika/logo-monogram-dark.webp';

const NBSP = '\u00A0';
/** Each part stays on one line, except that a date range may break after its dash
 * ("22 January –" / "2 February 2027") on the narrowest phones. */
const keepTogether = (text) =>
  text
    .split(' – ')
    .map((piece) => piece.replaceAll(' ', NBSP))
    .join(`${NBSP}– `);

/**
 * Page 0 — the landing patrika: a small जय जिनेन्द्र at the top, then "Groom weds Bride",
 * one line of welcome and the dates, centred in the open space below. There is no button:
 * the edge arrow, a swipe or the arrow keys turn the page, and leaving it starts the music.
 *
 * On a wedding day (IST) it also offers a button to that day's occasion: the one happening
 * now, else the next one today, else today's last (`live.focus`).
 */
export default function WelcomeFirstPage({ page, invocation, couple, welcome, live, onGoTo, reveal, flicker, showZones, priority, layoutZone, artworkPct, motionLevel, focus }) {
  const [first, second] = couple.order.map((who) => couple[who].name);

  return (
    <>
      <PatrikaArtwork src={page.image} alt={page.imageAlt} priority={priority} widthPct={artworkPct} preview={page.preview} focus={focus} layers={page.layers} motionLevel={motionLevel}>
        {/* The couple's monogram in the open space at the top; its outer ring turns slowly. */}
        <div aria-hidden="true" className="pk-welcome-logo">
          <img src={ringArt} alt="" draggable={false} className="pk-welcome-logo__ring" />
          <img src={monogramArt} alt="" draggable={false} className="pk-welcome-logo__mono" />
        </div>
      </PatrikaArtwork>
      <PatrikaTextZone zone={layoutZone ?? page.textZone} revealVariants={reveal.container} showOutline={showZones} fill>
        <m.div variants={reveal.item} className="flex items-center justify-center gap-[calc(var(--pk-s)*1.2)]">
          <DiyaMotif size={motifSizes.diyaSmall} flicker={flicker} />
          <PatrikaText as="p" variant="invocationDevanagari" lang={invocation.lang} className="whitespace-nowrap">
            {invocation.devanagari}
          </PatrikaText>
          <DiyaMotif size={motifSizes.diyaSmall} flicker={flicker} />
        </m.div>

        <div className="flex w-full flex-1 flex-col items-center justify-center gap-[calc(var(--pk-s)*3)] py-[calc(var(--pk-s)*3)]">
          {/* Groom weds Bride, side by side; it wraps around "weds" only on very narrow screens. */}
          <PatrikaText as="h1" variant="names" revealVariants={reveal.item} data-page-heading tabIndex={-1} className="flex flex-wrap items-baseline justify-center gap-x-[0.3em] px-2">
            <span className="whitespace-nowrap">{first}</span>
            <span style={textStyles.weds}>{couple.joiner}</span>
            <span className="whitespace-nowrap">{second}</span>
          </PatrikaText>

          {welcome.message && (
            <PatrikaText variant="tagline" revealVariants={reveal.item} className="mt-[calc(var(--pk-s)*1.6)] px-[calc(var(--pk-s)*2)]">
              {welcome.message}
            </PatrikaText>
          )}

          <OrnamentDivider revealVariants={reveal.item} />

          {welcome.datesLine?.length > 0 && (
            <PatrikaText variant="scheduleDate" revealVariants={reveal.item} className="mt-[calc(var(--pk-s)*1.6)] flex flex-wrap justify-center gap-x-[0.4em] gap-y-[calc(var(--pk-s)*0.8)]">
              {welcome.datesLine.map((part, i) => (
                <span key={part}>
                  {i > 0 && <span aria-hidden="true">·{NBSP}</span>}
                  {keepTogether(part)}
                </span>
              ))}
            </PatrikaText>
          )}

          {live?.focus && (
            <m.button type="button" variants={reveal.item} className="pk-today-link mt-[calc(var(--pk-s)*1.6)]" style={textStyles.detailStrong} onClick={() => onGoTo(live.focus.entry.pageIndex)}>
              <LiveTag kind={live.focus.status === 'done' ? 'today' : live.focus.status} />
              <span>
                {live.focus.status === 'done' ? 'Today: ' : ''}
                {live.focus.entry.name} · {live.focus.entry.time}
              </span>
              <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h13M13 6l6 6-6 6" />
              </svg>
            </m.button>
          )}
        </div>
      </PatrikaTextZone>
    </>
  );
}
