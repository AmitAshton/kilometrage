import type { CalendarDate } from './domain';

/** Today's local calendar date. The only place the UI reads the clock. */
export function today(now: Date = new Date()): CalendarDate {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
