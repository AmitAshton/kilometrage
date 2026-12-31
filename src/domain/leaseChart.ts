import { daysBetween } from './dates';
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
  /** The ideal line: Lease Kilometers that track the Target Pace exactly. Absent after Lease End. */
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
  /** End of the ideal line: the Free Allowance at the end of the Lease Term. */
  freeAllowance: { day: number; kilometers: number };
}

export function buildLeaseChart(lease: Lease, readings: OdometerReading[]): LeaseChart {
  const leaseTerm = daysBetween(lease.leaseStart, lease.leaseEnd) + 1;
  const point = (date: CalendarDate, leaseKilometers: number): ChartPoint => {
    const day = daysBetween(lease.leaseStart, date);
    return day > leaseTerm
      ? { day, date, leaseKilometers }
      : { day, date, leaseKilometers, idealKilometers: (lease.freeAllowance * day) / leaseTerm };
  };

  const sorted = [...readings].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const points = sorted.map((r) => point(r.date, r.odometer - lease.startingReading));
  if (points[0]?.day !== 0) points.unshift(point(lease.leaseStart, 0));
  const latest = points[points.length - 1];
  if (!points.some((p) => p.day === leaseTerm)) {
    const leaseEndPoint = { day: leaseTerm, date: lease.leaseEnd, idealKilometers: lease.freeAllowance };
    const at = points.findIndex((p) => p.day > leaseTerm);
    points.splice(at === -1 ? points.length : at, 0, leaseEndPoint);
  }

  return {
    points,
    ticks: axisTicks(lease.leaseStart, lease.leaseEnd, leaseTerm),
    lastDay: points[points.length - 1].day,
    latest: { day: latest.day, leaseKilometers: latest.leaseKilometers! },
    freeAllowance: { day: leaseTerm, kilometers: lease.freeAllowance },
  };
}

/** Every 12 months on a long Lease, 6 on a medium one, 3 on a short one. */
function axisTicks(leaseStart: CalendarDate, leaseEnd: CalendarDate, leaseTerm: number): AxisTick[] {
  const stepMonths = leaseTerm > 730 ? 12 : leaseTerm > 365 ? 6 : 3;
  // Leave at least half a step before Lease End so the last two labels don't collide.
  const lastTickDay = leaseTerm - (stepMonths * 30) / 2;
  const ticks: AxisTick[] = [{ day: 0, date: leaseStart }];
  for (let months = stepMonths; ; months += stepMonths) {
    const date = addMonths(leaseStart, months);
    const day = daysBetween(leaseStart, date);
    if (day > lastTickDay) break;
    ticks.push({ day, date });
  }
  ticks.push({ day: leaseTerm, date: leaseEnd });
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
