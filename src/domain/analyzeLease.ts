import { addDays, daysBetween } from './dates';
import { leaseKilometersAt, leaseTermOf } from './lease';
import { readingsWithinLease } from './leaseRules';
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
  /** Can exceed 100 once the Free Allowance is used up. */
  percentAllowanceUsed: number;
  /** Percent Allowance Used capped at 100, for filling a meter. */
  meterPercentAllowanceUsed: number;
  /** Never above 100: Elapsed Days are clamped to the Lease Term. */
  percentLeaseTermElapsed: number;
  /** Absent on zero Elapsed Days. */
  currentPace?: Pace;
  targetPace: Pace;
  /** Absent once no lease days remain (readings after Lease End). */
  remainingTargetPace?: Pace;
  /** The latest reading is after Lease End: figures are actual, not projected. */
  leaseEnded: boolean;
  /** Lease Kilometers expected at Lease End (actual once the Lease has ended). Absent on zero Elapsed Days. */
  projectedKilometers?: number;
  /** Projected Overage (and its cost) or Spare Kilometers. Absent with no projection. */
  outcome?: LeaseOutcome;
  /**
   * First day Lease Kilometers reach the Free Allowance at the Current Pace. Absent with no
   * Current Pace, a zero one, or when the Free Allowance would last past Lease End.
   */
  allowanceExhaustionDate?: CalendarDate;
  /** Current Pace against Target Pace. Absent on zero Elapsed Days. */
  paceStatus?: PaceStatus;
  /** km/day between the earliest reading in the 30 days before the latest and the latest. */
  recentPace?: Pace;
}

/** On track: ≤ Target Pace; slightly over: ≤ 5% above; well over: > 5% above. */
export type PaceStatus = 'on-track' | 'slightly-over' | 'well-over';

/** Overage Cost is in ILS, before CPI indexation and VAT changes. */
export type LeaseOutcome =
  | { kind: 'overage'; overageKilometers: number; overageCost: number }
  | { kind: 'spare'; spareKilometers: number };

/** A pace in km/day and in km per average month (365.25 / 12 days). */
export interface Pace {
  kmPerDay: number;
  kmPerMonth: number;
}

const DAYS_PER_MONTH = 365.25 / 12;

const pace = (kmPerDay: number): Pace => ({ kmPerDay, kmPerMonth: kmPerDay * DAYS_PER_MONTH });

/** Readings that break a Lease rule (listed as conflicts in Settings) are ignored. */
export function analyzeLease(lease: Lease, allReadings: OdometerReading[]): LeaseSnapshot | undefined {
  const readings = readingsWithinLease(lease, allReadings);
  const latest = latestReading(readings);
  if (!latest) return undefined;

  const leaseTerm = leaseTermOf(lease);
  const daysSinceStart = daysBetween(lease.leaseStart, latest.date);
  const leaseEnded = daysSinceStart >= leaseTerm;
  const elapsedDays = Math.min(daysSinceStart, leaseTerm);
  const leaseKilometers = leaseKilometersAt(lease, latest);
  const remainingKilometers = Math.max(0, lease.freeAllowance - leaseKilometers);
  const remainingDays = leaseTerm - elapsedDays;
  const percentAllowanceUsed = (leaseKilometers / lease.freeAllowance) * 100;

  return {
    asOf: latest.date,
    leaseTerm,
    elapsedDays,
    leaseKilometers,
    remainingKilometers,
    percentAllowanceUsed,
    meterPercentAllowanceUsed: Math.min(percentAllowanceUsed, 100),
    percentLeaseTermElapsed: (elapsedDays / leaseTerm) * 100,
    targetPace: pace(lease.freeAllowance / leaseTerm),
    ...(remainingDays > 0 && { remainingTargetPace: pace(remainingKilometers / remainingDays) }),
    leaseEnded,
    ...(elapsedDays > 0 && paceFigures(lease, leaseTerm, elapsedDays, leaseKilometers, leaseEnded)),
    ...recentPaceOf(readings, latest),
  };
}

const RECENT_PACE_WINDOW_DAYS = 30;
const RECENT_PACE_MIN_DAYS = 7;

/**
 * Recent Pace from the earliest reading dated within the 30 days before the latest (a reading
 * exactly 30 days before counts). Absent when that span is under 7 days.
 */
function recentPaceOf(readings: OdometerReading[], latest: OdometerReading) {
  const windowStart = addDays(latest.date, -RECENT_PACE_WINDOW_DAYS);
  const earliest = readings
    .filter((r) => r.date >= windowStart)
    .reduce((e, r) => (r.date < e.date ? r : e), latest);
  const days = daysBetween(earliest.date, latest.date);
  if (days < RECENT_PACE_MIN_DAYS) return undefined;
  return { recentPace: pace((latest.odometer - earliest.odometer) / days) };
}

/** Figures that depend on the Current Pace; only defined once days have elapsed. */
function paceFigures(
  lease: Lease,
  leaseTerm: number,
  elapsedDays: number,
  leaseKilometers: number,
  leaseEnded: boolean,
) {
  const currentPace = leaseKilometers / elapsedDays;
  const projectedKilometers = leaseEnded ? leaseKilometers : currentPace * leaseTerm;
  const exhaustionDays = allowanceExhaustionDays(lease, leaseTerm, elapsedDays, leaseKilometers);
  return {
    currentPace: pace(currentPace),
    projectedKilometers,
    outcome: outcomeOf(lease, projectedKilometers),
    paceStatus: paceStatusOf(lease, leaseTerm, elapsedDays, leaseKilometers),
    ...(exhaustionDays !== undefined && { allowanceExhaustionDate: addDays(lease.leaseStart, exhaustionDays) }),
  };
}

/**
 * Days from Lease Start = Free Allowance ÷ Current Pace, kept in integers so it rounds up exactly.
 * Undefined at zero Current Pace, or when the Free Allowance would outlast Lease End.
 */
function allowanceExhaustionDays(lease: Lease, leaseTerm: number, elapsedDays: number, leaseKilometers: number) {
  if (leaseKilometers <= 0) return undefined;
  const days = Math.ceil((lease.freeAllowance * elapsedDays) / leaseKilometers);
  return days < leaseTerm ? days : undefined;
}

/**
 * Compares Current Pace (Lease Kilometers ÷ Elapsed Days) with Target Pace (Free Allowance ÷ Lease Term)
 * cross-multiplied, so whole-number inputs compare exactly at the 0% and 5% boundaries.
 */
function paceStatusOf(lease: Lease, leaseTerm: number, elapsedDays: number, leaseKilometers: number): PaceStatus {
  const current = leaseKilometers * leaseTerm;
  const target = lease.freeAllowance * elapsedDays;
  if (current <= target) return 'on-track';
  if (current * 100 <= target * 105) return 'slightly-over';
  return 'well-over';
}

function outcomeOf(lease: Lease, projectedKilometers: number): LeaseOutcome {
  const overageKilometers = projectedKilometers - lease.freeAllowance;
  return overageKilometers > 0
    ? { kind: 'overage', overageKilometers, overageCost: overageKilometers * lease.overageRate }
    : { kind: 'spare', spareKilometers: lease.freeAllowance - projectedKilometers };
}

function latestReading(readings: OdometerReading[]): OdometerReading | undefined {
  return readings.reduce<OdometerReading | undefined>(
    (latest, r) => (!latest || r.date > latest.date ? r : latest),
    undefined,
  );
}
