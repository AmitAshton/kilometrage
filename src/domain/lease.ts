import { daysBetween } from './dates';
import type { Lease, OdometerReading } from './types';

/** Days from Lease Start to Lease End, counting both days. */
export const leaseTermOf = (lease: Lease): number => daysBetween(lease.leaseStart, lease.leaseEnd) + 1;

/** An Odometer Reading minus the Starting Reading. */
export const leaseKilometersAt = (lease: Lease, reading: OdometerReading): number =>
  reading.odometer - lease.startingReading;

/** Sort comparator: oldest Odometer Reading first. */
export const byDate = (a: OdometerReading, b: OdometerReading): number => daysBetween(b.date, a.date);
