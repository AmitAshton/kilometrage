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
