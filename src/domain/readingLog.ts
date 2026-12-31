import { daysBetween } from './dates';
import type { CalendarDate, Lease, OdometerReading } from './types';

export type ReadingLogError =
  | { kind: 'duplicate-date' }
  | { kind: 'before-lease-start' }
  | { kind: 'below-starting-reading' }
  | { kind: 'reading-not-found' }
  | { kind: 'non-monotonic'; conflict: 'below-earlier' | 'above-later'; reading: OdometerReading };

export type ReadingLogResult = { ok: true; log: OdometerReading[] } | { ok: false; error: ReadingLogError };

const byDate = (a: OdometerReading, b: OdometerReading) => daysBetween(b.date, a.date);

export function addReading(lease: Lease, log: OdometerReading[], reading: OdometerReading): ReadingLogResult {
  if (daysBetween(lease.leaseStart, reading.date) < 0) return { ok: false, error: { kind: 'before-lease-start' } };
  if (reading.odometer < lease.startingReading) return { ok: false, error: { kind: 'below-starting-reading' } };
  if (log.some((r) => r.date === reading.date)) return { ok: false, error: { kind: 'duplicate-date' } };
  const sorted = [...log].sort(byDate);
  const earlier = sorted.filter((r) => daysBetween(r.date, reading.date) > 0).at(-1);
  if (earlier && reading.odometer < earlier.odometer) {
    return { ok: false, error: { kind: 'non-monotonic', conflict: 'below-earlier', reading: earlier } };
  }
  const later = sorted.find((r) => daysBetween(reading.date, r.date) > 0);
  if (later && reading.odometer > later.odometer) {
    return { ok: false, error: { kind: 'non-monotonic', conflict: 'above-later', reading: later } };
  }
  return { ok: true, log: [...sorted, reading].sort(byDate) };
}

/** Replaces the reading dated `originalDate`; the date itself may change. */
export function editReading(
  lease: Lease,
  log: OdometerReading[],
  originalDate: CalendarDate,
  reading: OdometerReading,
): ReadingLogResult {
  if (!log.some((r) => r.date === originalDate)) return { ok: false, error: { kind: 'reading-not-found' } };
  return addReading(
    lease,
    log.filter((r) => r.date !== originalDate),
    reading,
  );
}
export function deleteReading(log: OdometerReading[], date: CalendarDate): ReadingLogResult {
  if (!log.some((r) => r.date === date)) return { ok: false, error: { kind: 'reading-not-found' } };
  return { ok: true, log: log.filter((r) => r.date !== date).sort(byDate) };
}
