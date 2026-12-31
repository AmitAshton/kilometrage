import type { CalendarDate } from './types';

const MS_PER_DAY = 86_400_000;

function parts(date: CalendarDate): [year: number, month: number, day: number] {
  const [y, m, d] = date.split('-').map(Number);
  return [y, m, d];
}

function toUtcDay(date: CalendarDate): number {
  const [y, m, d] = parts(date);
  return Date.UTC(y, m - 1, d) / MS_PER_DAY;
}

/** Midnight UTC of the calendar date, for formatting with `timeZone: 'UTC'`. */
export function toUtcDate(date: CalendarDate): Date {
  return new Date(toUtcDay(date) * MS_PER_DAY);
}

/** Whole days from `from` to `to` (to − from), immune to DST. */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return toUtcDay(to) - toUtcDay(from);
}

/** The calendar date `days` whole days after `date`. */
export function addDays(date: CalendarDate, days: number): CalendarDate {
  return new Date((toUtcDay(date) + days) * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Same day-of-month `months` later, clamped to that month's last day. */
export function addMonths(date: CalendarDate, months: number): CalendarDate {
  const [y, m, d] = parts(date);
  const lastDayOfMonth = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDayOfMonth))).toISOString().slice(0, 10);
}
