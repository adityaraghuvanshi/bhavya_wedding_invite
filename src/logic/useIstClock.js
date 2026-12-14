import { useEffect, useState } from 'react';
import { istNow } from './eventTimeline';

/**
 * The time now in IST ({ date, minutes }), updated on every new minute while the page is
 * open (paused while the tab is hidden, refreshed when the guest comes back).
 *
 * Testing: `?now=2027-02-01T10:30` freezes the clock at that IST date and time.
 */
const NOW_PATTERN = /^(\d{4}-\d{2}-\d{2})T(\d{1,2}):(\d{2})$/;

export function readForcedClock() {
  if (typeof window === 'undefined') return null;
  const match = new URLSearchParams(window.location.search).get('now')?.match(NOW_PATTERN);
  return match ? { date: match[1], minutes: Number(match[2]) * 60 + Number(match[3]) } : null;
}

/** The clock as the patrika opens (forced or real): used to pick the landing page. */
export const readIstClock = () => readForcedClock() ?? istNow();

const sameClock = (a, b) => a.date === b.date && a.minutes === b.minutes;

export function useIstClock() {
  const [clock, setClock] = useState(readIstClock);

  useEffect(() => {
    if (readForcedClock()) return undefined;
    let timer = 0;
    const update = () => setClock((prev) => {
      const next = istNow();
      return sameClock(prev, next) ? prev : next;
    });
    const schedule = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      update();
      // Wake just after the next minute begins.
      timer = setTimeout(schedule, 60_000 - (Date.now() % 60_000) + 50);
    };
    schedule();
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, []);

  return clock;
}
