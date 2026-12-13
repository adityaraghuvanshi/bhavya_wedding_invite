/**
 * Turns the ISO dates in weddingData.js into guest-facing labels, so weekdays are
 * always computed (never typed by hand) and stay correct if a date changes.
 */
const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** Parses YYYY-MM-DD as a local calendar date (no timezone shift). */
function parseIsoDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** "2027-02-01" → "Monday, 1 February 2027" */
export function formatEventDate(iso) {
  const parts = Object.fromEntries(DATE_FORMAT.formatToParts(parseIsoDate(iso)).map((p) => [p.type, p.value]));
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year}`;
}

/**
 * Venue footer for a page: "<venue>, <city>". The city is left out when it is already
 * the page title (e.g. the Nandurbar page) and there is no venue to qualify it.
 */
export function buildVenueLine({ venue = '', city = '', title = '' }) {
  if (!venue) return city && city !== title ? city : '';
  return city ? `${venue}, ${city}` : venue;
}

/**
 * A day whose only item is the page's own ceremony (e.g. "3:30 PM · Mameru" under the
 * title "Mameru") shows just the time, so the title is not repeated on a small screen.
 */
const isSoloTitleItem = (day, page) => day.items.length === 1 && day.items[0].name === page.title;

/** Adds `dateLabel` to every schedule day and a `venueLine`; pages without a schedule pass through. */
export function withScheduleLabels(page) {
  if (!page.schedule) return page;
  return {
    ...page,
    venueLine: buildVenueLine(page),
    schedule: page.schedule.map((day) => ({
      ...day,
      dateLabel: formatEventDate(day.date),
      timeOnly: isSoloTitleItem(day, page),
    })),
  };
}
