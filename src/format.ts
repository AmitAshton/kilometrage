import type { CalendarDate } from './domain';

// Hebrew-locale display formatting. Formatting only — no domain arithmetic.
const kmFormat = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 0 });
const percentFormat = new Intl.NumberFormat('he-IL', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const dateFormat = new Intl.DateTimeFormat('he-IL', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Whole kilometers, e.g. "2,000". */
export const formatKm = (km: number): string => kmFormat.format(km);

/** A 0–100 percentage with one decimal, e.g. "4.4%". */
export const formatPercent = (percent: number): string => `${percentFormat.format(percent)}%`;

/** A calendar date in Hebrew, e.g. "10 באפריל 2025". */
export const formatDate = (date: CalendarDate): string => dateFormat.format(new Date(`${date}T00:00:00Z`));

const paceFormat = new Intl.NumberFormat('he-IL', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const ilsFormat = new Intl.NumberFormat('he-IL', {
  style: 'currency',
  currency: 'ILS',
  maximumFractionDigits: 0,
});

/** A pace with one decimal, e.g. "41.1". */
export const formatPace = (km: number): string => paceFormat.format(km);

/** Whole ILS, e.g. "‏4,900 ₪". */
export const formatIls = (ils: number): string => ilsFormat.format(ils);
