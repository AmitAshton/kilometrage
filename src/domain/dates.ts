import type { CalendarDate } from './types';

const MS_PER_DAY = 86_400_000;

function toUtcDay(date: CalendarDate): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / MS_PER_DAY;
}

/** Whole days from `from` to `to` (to − from), immune to DST. */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return toUtcDay(to) - toUtcDay(from);
}

/** The calendar date `days` whole days after `date`. */
export function addDays(date: CalendarDate, days: number): CalendarDate {
  return new Date((toUtcDay(date) + days) * MS_PER_DAY).toISOString().slice(0, 10);
}
