import type { CalendarDate } from './domain';
import { toUtcDate } from './domain/dates';

// Hebrew-locale display formatting. Formatting only — no domain arithmetic.
const kmFormat = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 0 });
const oneDecimalFormat = new Intl.NumberFormat('he-IL', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat('he-IL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthYearFormat = new Intl.DateTimeFormat('he-IL', { month: 'short', year: '2-digit', timeZone: 'UTC' });
const ilsFormat = new Intl.NumberFormat('he-IL', {
  style: 'currency',
  currency: 'ILS',
  maximumFractionDigits: 0,
});

/** Whole kilometers, e.g. "2,000". */
export const formatKm = (km: number): string => kmFormat.format(km);

/** A 0–100 percentage with one decimal, e.g. "4.4%". */
export const formatPercent = (percent: number): string => `${oneDecimalFormat.format(percent)}%`;

/** A calendar date in Hebrew, e.g. "10 באפריל 2025". */
export const formatDate = (date: CalendarDate): string => dateFormat.format(toUtcDate(date));

/** Short Hebrew month and year, for a time axis, e.g. "מרץ 25". */
export const formatMonthYear = (date: CalendarDate): string => monthYearFormat.format(toUtcDate(date));

/** A pace with one decimal, e.g. "41.1". */
export const formatPace = (km: number): string => oneDecimalFormat.format(km);

/** Whole ILS, e.g. "‏4,900 ₪". */
export const formatIls = (ils: number): string => ilsFormat.format(ils);
