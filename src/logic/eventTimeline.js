/**
 * The wedding's timeline in India Standard Time, whatever the guest's phone is set to.
 *
 * Every schedule item in weddingData.js becomes an entry with a start and an end (minutes
 * after midnight, IST). From the time now (IST) this works out:
 *   - which page to open on: on a wedding day, the page with the occasion happening now,
 *     else the next one that day, else (late evening) that day's last one; on other days
 *     the welcome page;
 *   - each of today's items: 'now' (happening), 'next' (the one coming up), 'done' (over);
 *   - the dates to tag "Today" / "Tomorrow".
 *
 * An item's end: its own range ("7:00–8:30 AM") or `ends: '11:30 PM'` if given; otherwise
 * the next item that day (on any page) starts, but at most EVENT_TIME.defaultDurationMin.
 * Pure functions only (no React), so they can be tested with any date.
 */

export const IST = 'Asia/Kolkata';

const TIME_PATTERN = /^(\d{1,2}):(\d{2})\s*(AM|PM)?(?:\s*[–—-]\s*(\d{1,2}):(\d{2})\s*(AM|PM)?)?$/i;

const toMinutes = (hours, minutes, meridiem) => ((Number(hours) % 12) + (meridiem.toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(minutes);

/** "10:00 AM" → { start: 600, end: null } · "7:00–8:30 AM" → { start: 420, end: 510 } · unknown → null */
export function parseTimeRange(text = '') {
  const match = text.trim().match(TIME_PATTERN);
  if (!match) return null;
  const [, h1, m1, mer1, h2, m2, mer2] = match;
  const startMeridiem = mer1 ?? mer2;
  if (!startMeridiem) return null;
  let start = toMinutes(h1, m1, startMeridiem);
  const end = h2 ? toMinutes(h2, m2, mer2 ?? startMeridiem) : null;
  // "11:30–12:30 PM": the start borrowed PM from the end but is really the morning.
  if (end !== null && !mer1 && start > end) start -= 12 * 60;
  return { start, end };
}

/** Identifies one schedule item across the app. */
export const itemKey = (date, item) => `${date}|${item.time}|${item.name}`;

/** Every schedule item of every page, in time order, with its page and its start / end. */
export function buildTimeline(pages, { defaultDurationMin = 120 } = {}) {
  const entries = [];
  pages.forEach((page, pageIndex) => {
    for (const day of page.schedule ?? []) {
      for (const item of day.items) {
        const range = parseTimeRange(item.time);
        if (!range) continue;
        const ends = item.ends ? parseTimeRange(item.ends)?.start : null;
        entries.push({ key: itemKey(day.date, item), pageIndex, date: day.date, name: item.name, time: item.time, main: !!item.highlight, start: range.start, end: ends ?? range.end });
      }
    }
  });
  entries.sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start);

  return entries.map((entry) => {
    if (entry.end !== null) return entry;
    const following = entries.find((other) => other.date === entry.date && other.start > entry.start);
    const end = Math.min(entry.start + defaultDurationMin, following ? following.start : Infinity);
    return { ...entry, end };
  });
}

const IST_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: IST,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** The time now in IST: { date: 'YYYY-MM-DD', minutes: minutes after midnight }. */
export function istNow(now = new Date()) {
  const p = Object.fromEntries(IST_PARTS.formatToParts(now).map((part) => [part.type, part.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

/** 'YYYY-MM-DD' + n days (calendar arithmetic, no timezone involved). */
export function addDays(date, days) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Today's occasion to point guests to: the main one happening now (or any one happening
 * now), else the next one today, else today's last. Null when nothing is on today.
 */
export function todaysFocus(timeline, clock) {
  const today = timeline.filter((e) => e.date === clock.date);
  if (!today.length) return null;
  const happening = today.filter((e) => e.start <= clock.minutes && clock.minutes < e.end);
  if (happening.length) {
    const pick = [...happening].reverse().find((e) => e.main) ?? happening[happening.length - 1];
    return { entry: pick, status: 'now' };
  }
  const upcoming = today.find((e) => e.start > clock.minutes);
  if (upcoming) return { entry: upcoming, status: 'next' };
  return { entry: today[today.length - 1], status: 'done' };
}

/** The page to open on at this time, or null (no occasions today: open on the welcome page). */
export const landingPageIndex = (timeline, clock) => todaysFocus(timeline, clock)?.entry.pageIndex ?? null;

/**
 * The schedule as it stands now: each of today's items' status ('now' | 'next' | 'done'),
 * the dates for "Today" / "Tomorrow", and today's focus (see todaysFocus).
 */
export function liveSchedule(timeline, clock) {
  const status = new Map();
  let nextMarked = false;
  for (const entry of timeline) {
    if (entry.date !== clock.date) continue;
    if (entry.end <= clock.minutes) status.set(entry.key, 'done');
    else if (entry.start <= clock.minutes) status.set(entry.key, 'now');
    else if (!nextMarked) {
      status.set(entry.key, 'next');
      nextMarked = true;
    }
  }
  return { status, today: clock.date, tomorrow: addDays(clock.date, 1), focus: todaysFocus(timeline, clock) };
}
