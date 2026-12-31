import type { ReadingLogError } from './readingLog';
import type { Lease, OdometerReading } from './types';

export type LeaseError =
  | { kind: 'lease-end-before-start' }
  /** Must be a positive whole number of km. */
  | { kind: 'invalid-free-allowance' }
  /** Must be zero or more ILS/km. */
  | { kind: 'invalid-overage-rate' }
  /** Must be zero or more. */
  | { kind: 'invalid-starting-reading' };

/** Returns every rule the Lease parameters break; empty when valid. */
export function validateLease(lease: Lease): LeaseError[] {
  const errors: LeaseError[] = [];
  // YYYY-MM-DD strings compare chronologically.
  if (lease.leaseEnd < lease.leaseStart) errors.push({ kind: 'lease-end-before-start' });
  if (!(Number.isInteger(lease.freeAllowance) && lease.freeAllowance > 0)) {
    errors.push({ kind: 'invalid-free-allowance' });
  }
  if (!(lease.overageRate >= 0)) errors.push({ kind: 'invalid-overage-rate' });
  if (!(lease.startingReading >= 0)) errors.push({ kind: 'invalid-starting-reading' });
  return errors;
}

export interface ReadingConflict {
  reading: OdometerReading;
  /** The same error kinds the Readings Log rejects new readings with. */
  kind: Extract<ReadingLogError['kind'], 'before-lease-start' | 'below-starting-reading'>;
}

/**
 * Existing readings that break the reading-log rules under (possibly edited)
 * Lease parameters. Surfaced to the user; never dropped automatically.
 */
export function findReadingConflicts(lease: Lease, readings: OdometerReading[]): ReadingConflict[] {
  const conflicts: ReadingConflict[] = [];
  for (const reading of readings) {
    if (reading.date < lease.leaseStart) conflicts.push({ reading, kind: 'before-lease-start' });
    else if (reading.odometer < lease.startingReading) conflicts.push({ reading, kind: 'below-starting-reading' });
  }
  return conflicts;
}
