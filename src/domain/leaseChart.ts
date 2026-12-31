import { daysBetween } from './dates';
import { readingsWithinLease } from './leaseRules';
import type { CalendarDate, Lease, OdometerReading } from './types';

/**
 * One x position on the readings chart. A point may sit on the readings line
 * (an Odometer Reading, or 0 at Lease Start), on the ideal line, or both.
 */
export interface ChartPoint {
  /** Days since Lease Start (Elapsed Days at a reading). */
  day: number;
  date: CalendarDate;
  /** Present on the readings line only. */
  leaseKilometers?: number;
  /** The Ideal Line: 0 at Lease Start to the Free Allowance at Lease End. Absent after Lease End. */
  idealKilometers?: number;
}

export interface AxisTick {
  day: number;
  date: CalendarDate;
}

/** Everything the readings chart plots; the component only maps these to marks. */
export interface LeaseChart {
  /** Sorted by day. */
  points: ChartPoint[];
  /** Time-axis ticks: Lease Start, regular lease anniversaries, Lease End. */
  ticks: AxisTick[];
  /** Right edge of the time axis, in days since Lease Start. */
  lastDay: number;
  /** End of the readings line. */
  latest: { day: number; leaseKilometers: number };
  /** End of the Ideal Line: the Free Allowance at Lease End. */
  freeAllowance: { day: number; kilometers: number };
}

/** Readings that break a Lease rule (listed as conflicts in Settings) are left out. */
export function buildLeaseChart(lease: Lease, readings: OdometerReading[]): LeaseChart {
  // Days are counted like Elapsed Days, so a reading dated Lease End sits on the Lease End point.
  const leaseEndDay = daysBetween(lease.leaseStart, lease.leaseEnd);
  const idealAt = (day: number) => (leaseEndDay === 0 ? lease.freeAllowance : (lease.freeAllowance * day) / leaseEndDay);
  const point = (date: CalendarDate, leaseKilometers: number): ChartPoint => {
    const day = daysBetween(lease.leaseStart, date);
    return day > leaseEndDay
      ? { day, date, leaseKilometers }
      : { day, date, leaseKilometers, idealKilometers: idealAt(day) };
  };

  const sorted = readingsWithinLease(lease, readings).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const points = sorted.map((r) => point(r.date, r.odometer - lease.startingReading));
  if (points[0]?.day !== 0) points.unshift(point(lease.leaseStart, 0));
  const latest = points[points.length - 1];
  if (!points.some((p) => p.day === leaseEndDay)) {
    const leaseEndPoint = { day: leaseEndDay, date: lease.leaseEnd, idealKilometers: lease.freeAllowance };
    const at = points.findIndex((p) => p.day > leaseEndDay);
    points.splice(at === -1 ? points.length : at, 0, leaseEndPoint);
  }

  return {
    points,
    ticks: axisTicks(lease.leaseStart, lease.leaseEnd, leaseEndDay),
    lastDay: points[points.length - 1].day,
    latest: { day: latest.day, leaseKilometers: latest.leaseKilometers! },
    freeAllowance: { day: leaseEndDay, kilometers: lease.freeAllowance },
  };
}

/** Every 12 months on a long Lease, 6 on a medium one, 3 on a short one. */
function axisTicks(leaseStart: CalendarDate, leaseEnd: CalendarDate, leaseEndDay: number): AxisTick[] {
  const stepMonths = leaseEndDay >= 730 ? 12 : leaseEndDay >= 365 ? 6 : 3;
  // Leave at least half a step before Lease End so the last two labels don't collide.
  const lastTickDay = leaseEndDay - (stepMonths * 30) / 2;
  const ticks: AxisTick[] = [{ day: 0, date: leaseStart }];
  for (let months = stepMonths; ; months += stepMonths) {
    const date = addMonths(leaseStart, months);
    const day = daysBetween(leaseStart, date);
    if (day > lastTickDay) break;
    ticks.push({ day, date });
  }
  ticks.push({ day: leaseEndDay, date: leaseEnd });
  return ticks;
}

/** Same day-of-month `months` later, clamped to the month's last day. */
function addMonths(date: CalendarDate, months: number): CalendarDate {
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDayOfMonth = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDayOfMonth));
  return target.toISOString().slice(0, 10);
}
