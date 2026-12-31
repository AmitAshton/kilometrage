import { daysBetween } from './dates';
import type { CalendarDate, Lease, OdometerReading } from './types';

/**
 * Every figure the UI shows. The UI renders these values as-is and does no
 * arithmetic of its own. Percentages are on a 0–100 scale.
 */
export interface LeaseSnapshot {
  /** Date of the latest Odometer Reading; every figure is anchored to it. */
  asOf: CalendarDate;
  leaseTerm: number;
  /** Clamped to the Lease Term for readings after Lease End. */
  elapsedDays: number;
  /** Latest Odometer Reading minus the Starting Reading. */
  leaseKilometers: number;
  /** Free Allowance not yet used; never negative. */
  remainingKilometers: number;
  percentAllowanceUsed: number;
  percentLeaseTermElapsed: number;
}

export function analyzeLease(lease: Lease, readings: OdometerReading[]): LeaseSnapshot | undefined {
  const latest = latestReading(readings);
  if (!latest) return undefined;

  const leaseTerm = daysBetween(lease.leaseStart, lease.leaseEnd) + 1;
  const elapsedDays = Math.min(daysBetween(lease.leaseStart, latest.date), leaseTerm);
  const leaseKilometers = latest.odometer - lease.startingReading;

  return {
    asOf: latest.date,
    leaseTerm,
    elapsedDays,
    leaseKilometers,
    remainingKilometers: Math.max(0, lease.freeAllowance - leaseKilometers),
    percentAllowanceUsed: (leaseKilometers / lease.freeAllowance) * 100,
    percentLeaseTermElapsed: (elapsedDays / leaseTerm) * 100,
  };
}

function latestReading(readings: OdometerReading[]): OdometerReading | undefined {
  return readings.reduce<OdometerReading | undefined>(
    (latest, r) => (!latest || r.date > latest.date ? r : latest),
    undefined,
  );
}
