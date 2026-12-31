import { m } from 'motion/react';
import { textStyles } from '../../constants/theme';
import PatrikaArtwork from '../primitives/PatrikaArtwork';
import PatrikaTextZone from '../primitives/PatrikaTextZone';
import PatrikaText from '../primitives/PatrikaText';
import OrnamentDivider from '../primitives/OrnamentDivider';
import DiscoLights from '../primitives/LazyDiscoLights';
import LiveTag from '../primitives/LiveTag';
import { itemKey } from '../../logic/eventTimeline';

const PinIcon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false" fill="currentColor" className="inline-block shrink-0 align-[-0.125em]">
    <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
  </svg>
);

/**
 * Reusable renderer for every ceremony page: Hindi title, then a day-by-day schedule
 * (time · ceremony · venue), all inside the page's textZone so the artwork's own
 * title, couple illustration and motifs stay uncovered.
 *
 * On the wedding days (IST, from `live`): the date is tagged "Today" or "Tomorrow", and
 * today's items are marked: the one happening now highlighted with a "Now" tag, the next
 * one "Up next", and those already over softly dimmed.
 */
export default function CeremonyPatrikaPage({ page, live, reveal, flicker, showZones, priority, layoutZone, artworkPct, motionLevel, focus }) {
  const dayTag = (date) => (date === live?.today ? 'today' : date === live?.tomorrow ? 'tomorrow' : null);
  const itemStatus = (date, item) => live?.status.get(itemKey(date, item)) ?? null;
  // Only "now" and "next" get a tag; "done" is shown by dimming alone.
  const itemTag = (status) => (status === 'now' || status === 'next' ? status : null);

  return (
    <>
      <PatrikaArtwork src={page.image} alt={page.imageAlt} priority={priority} widthPct={artworkPct} preview={page.preview} focus={focus} layers={page.layers} motionLevel={motionLevel} mark={page.textZone} markScale={page.markScale}>
        {page.disco && <DiscoLights motionLevel={motionLevel} />}
      </PatrikaArtwork>
      <PatrikaTextZone zone={layoutZone ?? page.textZone} revealVariants={reveal.container} showOutline={showZones} className="gap-[calc(var(--pk-s)*2.2)]">
        {/* Headings are in Hindi. When the artwork already paints the title (“संगीत”), it is
            not repeated: the heading stays for screen readers only. */}
        <m.h2
          variants={reveal.item}
          data-page-heading
          tabIndex={-1}
          lang="hi"
          className={page.titleInArtwork ? 'sr-only' : 'flex flex-col items-center rounded-lg px-2'}
        >
          <PatrikaText as="span" variant="eventTitleHindi">
            {page.titleDevanagari}
          </PatrikaText>
        </m.h2>

        {page.tagline && (
          <PatrikaText variant="tagline" revealVariants={reveal.item}>
            {page.tagline}
          </PatrikaText>
        )}

        <OrnamentDivider revealVariants={reveal.item} withDiyas flicker={flicker} />

        {page.schedule.map((day) => (
          <m.div key={day.date} variants={reveal.item} className="flex w-full flex-col items-center gap-[calc(var(--pk-s)*1.6)] not-first-of-type:mt-[calc(var(--pk-s)*2.5)]">
            <PatrikaText as="h3" variant="scheduleDate">
              <time dateTime={day.date}>{day.dateLabel}</time>
              <LiveTag kind={dayTag(day.date)} />
            </PatrikaText>
            {day.timeOnly ? (
              <PatrikaText
                variant="scheduleNameHighlight"
                className="pk-sched-row px-[0.3em]"
                data-status={itemStatus(day.date, day.items[0]) ?? undefined}
                aria-current={itemStatus(day.date, day.items[0]) === 'now' ? 'time' : undefined}
              >
                <span className="sr-only">{day.items[0].name} at </span>
                {day.items[0].time}
                <LiveTag kind={itemTag(itemStatus(day.date, day.items[0]))} />
              </PatrikaText>
            ) : (
            <ul className="grid max-w-full grid-cols-[auto_minmax(0,auto)] gap-x-[calc(var(--pk-s)*3)] gap-y-[calc(var(--pk-s)*1.6)] text-left">
              {day.items.map((item) => (
                <li
                  key={`${item.time}-${item.name}`}
                  className="pk-sched-row col-span-2 grid grid-cols-subgrid items-baseline"
                  data-status={itemStatus(day.date, item) ?? undefined}
                  aria-current={itemStatus(day.date, item) === 'now' ? 'time' : undefined}
                >
                  <PatrikaText as="span" variant="scheduleTime" className="text-right">
                    {item.time}
                  </PatrikaText>
                  <span className="flex flex-col">
                    <PatrikaText as="span" variant={item.highlight ? 'scheduleNameHighlight' : 'scheduleName'}>
                      {item.name}
                      <LiveTag kind={itemTag(itemStatus(day.date, item))} />
                    </PatrikaText>
                    {item.venue && (
                      <PatrikaText as="span" variant="scheduleVenue">
                        {item.venue}
                      </PatrikaText>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            )}
          </m.div>
        ))}

        {page.venueLine && page.mapUrl ? (
          <m.a variants={reveal.item} href={page.mapUrl} target="_blank" rel="noopener noreferrer" className="pk-venue-link" style={textStyles.small}>
            <span className="pk-venue-link__name">
              <PinIcon /> <span className="sr-only">Venue: </span>
              {page.venueLine}
            </span>
            <span className="pk-venue-link__cue">
              Tap for map &amp; directions <span aria-hidden="true">↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </span>
          </m.a>
        ) : (
          page.venueLine && (
            <PatrikaText variant="small" revealVariants={reveal.item} className="mt-[var(--pk-s)]">
              <PinIcon /> <span className="sr-only">Venue: </span>
              {page.venueLine}
            </PatrikaText>
          )
        )}

        {page.note && (
          <PatrikaText variant="hint" revealVariants={reveal.item}>
            {page.note}
          </PatrikaText>
        )}

        {page.mapUrl && !page.venueLine && (
          <m.a variants={reveal.item} href={page.mapUrl} target="_blank" rel="noopener noreferrer" className="pk-link" style={textStyles.small}>
            View venue on map<span className="sr-only"> (opens in a new tab)</span>
          </m.a>
        )}
      </PatrikaTextZone>
    </>
  );
}
