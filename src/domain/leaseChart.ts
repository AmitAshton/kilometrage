import { addMonths, daysBetween } from './dates';
import { byDate, leaseKilometersAt, leaseTermOf } from './lease';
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
  /**
   * Right edge of the time axis, in days since Lease Start. While the readings
   * cover less than half the Lease, the axis is zoomed to them (see `zoomedTicks`).
   */
  lastDay: number;
  /** End of the readings line. */
  latest: { day: number; leaseKilometers: number };
  /** Where the Ideal Line heads: the Free Allowance at Lease End. */
  freeAllowance: number;
  /** Round kilometer values for the vertical axis, from 0 to at least the highest plotted value. */
  kilometerTicks: number[];
}

/** Readings that break a Lease rule (listed as conflicts in Settings) are left out. */
export function buildLeaseChart(lease: Lease, readings: OdometerReading[]): LeaseChart {
  // Days are counted like Elapsed Days, so a reading dated Lease End sits on the Lease End point.
  const leaseEndDay = leaseTermOf(lease) - 1;
  const idealAt = (day: number) => (leaseEndDay === 0 ? lease.freeAllowance : (lease.freeAllowance * day) / leaseEndDay);
  const point = (date: CalendarDate, leaseKilometers: number): ChartPoint => {
    const day = daysBetween(lease.leaseStart, date);
    return day > leaseEndDay
      ? { day, date, leaseKilometers }
      : { day, date, leaseKilometers, idealKilometers: idealAt(day) };
  };

  const sorted = readingsWithinLease(lease, readings).sort(byDate);
  const points = sorted.map((r) => point(r.date, leaseKilometersAt(lease, r)));
  if (points[0]?.day !== 0) points.unshift(point(lease.leaseStart, 0));
  const latest = points[points.length - 1];

  const zoomed = sorted.length > 0 ? zoomedTicks(lease.leaseStart, latest.day, leaseEndDay) : undefined;
  if (zoomed) {
    const edge = zoomed[zoomed.length - 1];
    points.push({ ...edge, idealKilometers: idealAt(edge.day) });
    return {
      points,
      kilometerTicks: kilometerTicks(points),
      ticks: zoomed,
      lastDay: edge.day,
      latest: { day: latest.day, leaseKilometers: latest.leaseKilometers! },
      freeAllowance: lease.freeAllowance,
    };
  }

  if (!points.some((p) => p.day === leaseEndDay)) {
    const leaseEndPoint = { day: leaseEndDay, date: lease.leaseEnd, idealKilometers: lease.freeAllowance };
    const at = points.findIndex((p) => p.day > leaseEndDay);
    points.splice(at === -1 ? points.length : at, 0, leaseEndPoint);
  }

  return {
    points,
    kilometerTicks: kilometerTicks(points),
    ticks: axisTicks(lease.leaseStart, lease.leaseEnd, leaseEndDay),
    lastDay: points[points.length - 1].day,
    latest: { day: latest.day, leaseKilometers: latest.leaseKilometers! },
    freeAllowance: lease.freeAllowance,
  };
}

/** Days shown at least, however early the latest reading. */
const MIN_ZOOM_DAYS = 90;

/**
 * Ticks for an axis zoomed to the readings: Lease Start, then whole-month steps up to
 * the first step at or past twice the latest reading's day (at least 90 days), so the
 * readings fill about half the plot. Undefined once that would reach Lease End.
 */
function zoomedTicks(leaseStart: CalendarDate, latestDay: number, leaseEndDay: number): AxisTick[] | undefined {
  const minDays = Math.max(2 * latestDay, MIN_ZOOM_DAYS);
  const stepMonths = minDays <= 120 ? 1 : minDays <= 240 ? 2 : minDays <= 365 ? 3 : 6;
  const ticks: AxisTick[] = [{ day: 0, date: leaseStart }];
  for (let months = stepMonths; ticks[ticks.length - 1].day < minDays; months += stepMonths) {
    const date = addMonths(leaseStart, months);
    ticks.push({ day: daysBetween(leaseStart, date), date });
  }
  return ticks[ticks.length - 1].day < leaseEndDay ? ticks : undefined;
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

const KILOMETER_STEPS = [1, 1.5, 2, 2.5, 3, 5, 10];

/** About four intervals of a round step (1, 1.5, 2, 2.5, 3 or 5 × a power of ten). */
function kilometerTicks(points: ChartPoint[]): number[] {
  const highest = Math.max(1, ...points.map((p) => Math.max(p.leaseKilometers ?? 0, p.idealKilometers ?? 0)));
  const rough = highest / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = magnitude * KILOMETER_STEPS.find((s) => s * magnitude >= rough)!;
  const ticks = [0];
  while (ticks[ticks.length - 1] < highest) ticks.push(ticks.length * step);
  return ticks;
}
