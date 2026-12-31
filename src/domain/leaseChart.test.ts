import { buildLeaseChart, type Lease, type LeaseChart, type OdometerReading } from '.';

// Synthetic reference fixture from the spec (never real lease values).
const referenceLease: Lease = {
  leaseStart: '2025-03-01',
  leaseEnd: '2028-02-29',
  freeAllowance: 45_000,
  overageRate: 0.5,
  startingReading: 0,
};
const referenceReadings: OdometerReading[] = [{ date: '2025-04-10', odometer: 2_000 }];
// Past mid-Lease, so the chart shows the whole Lease rather than zooming in.
const midLeaseReadings: OdometerReading[] = [{ date: '2026-09-01', odometer: 25_000 }];

const idealLine = (chart: LeaseChart) =>
  chart.points.filter((p) => p.idealKilometers !== undefined).map((p) => [p.day, p.idealKilometers]);
const readingsLine = (chart: LeaseChart) =>
  chart.points.filter((p) => p.leaseKilometers !== undefined).map((p) => [p.date, p.leaseKilometers]);

describe('buildLeaseChart', () => {
  it('draws the Ideal Line from 0 at Lease Start to the Free Allowance at Lease End', () => {
    const chart = buildLeaseChart(referenceLease, midLeaseReadings);
    expect(chart.points[0]).toMatchObject({ day: 0, date: '2025-03-01', idealKilometers: 0 });
    // Days are counted like Elapsed Days: Lease End is 1095 days after Lease Start.
    expect(chart.points.at(-1)).toEqual({ day: 1095, date: '2028-02-29', idealKilometers: 45_000 });
  });

  it('puts a reading dated Lease End on the Lease End point of the Ideal Line', () => {
    const chart = buildLeaseChart(referenceLease, [{ date: '2028-02-29', odometer: 44_000 }]);
    expect(chart.points.at(-1)).toEqual({
      day: 1095,
      date: '2028-02-29',
      leaseKilometers: 44_000,
      idealKilometers: 45_000,
    });
    expect(chart.points.filter((p) => p.date === '2028-02-29')).toHaveLength(1);
  });

  it('keeps the Lease End point when a reading is dated the day after Lease End', () => {
    const chart = buildLeaseChart(referenceLease, [{ date: '2028-03-01', odometer: 46_000 }]);
    expect(idealLine(chart).at(-1)).toEqual([1095, 45_000]);
    expect(chart.points.at(-1)).toEqual({ day: 1096, date: '2028-03-01', leaseKilometers: 46_000 });
  });

  it('plots Lease Kilometers per reading, oldest first, from 0 at Lease Start, ending at the latest reading', () => {
    const chart = buildLeaseChart({ ...referenceLease, startingReading: 1_000 }, [
      { date: '2025-05-20', odometer: 4_500 },
      { date: '2025-04-10', odometer: 3_000 },
    ]);
    expect(readingsLine(chart)).toEqual([
      ['2025-03-01', 0],
      ['2025-04-10', 2_000],
      ['2025-05-20', 3_500],
    ]);
  });

  it('puts the ideal Lease Kilometers on each reading date, for comparison', () => {
    const reading = buildLeaseChart(referenceLease, referenceReadings).points.find((p) => p.day === 40);
    // 45,000 km × 40 / 1095 days from Lease Start to Lease End
    expect(reading?.idealKilometers).toBeCloseTo(1_643.84, 2);
  });

  it('does not add a Lease Start point when a reading is dated Lease Start', () => {
    const chart = buildLeaseChart({ ...referenceLease, startingReading: 500 }, [
      { date: '2025-03-01', odometer: 520 },
    ]);
    expect(chart.points[0]).toEqual({ day: 0, date: '2025-03-01', leaseKilometers: 20, idealKilometers: 0 });
    expect(chart.points).toHaveLength(2);
  });

  it('stops the ideal line at Lease End when readings continue after it', () => {
    const chart = buildLeaseChart(referenceLease, [
      { date: '2028-01-01', odometer: 40_000 },
      { date: '2028-04-01', odometer: 50_000 },
    ]);
    expect(idealLine(chart).at(-1)).toEqual([1095, 45_000]);
    expect(chart.points.at(-1)).toEqual({ day: 1127, date: '2028-04-01', leaseKilometers: 50_000 });
    expect(chart.lastDay).toBe(1127);
  });

  it('spans exactly Lease Start to Lease End while readings are within it', () => {
    expect(buildLeaseChart(referenceLease, midLeaseReadings).lastDay).toBe(1095);
  });

  it('ticks the time axis at Lease Start, each lease anniversary and Lease End', () => {
    expect(buildLeaseChart(referenceLease, midLeaseReadings).ticks).toEqual([
      { day: 0, date: '2025-03-01' },
      { day: 365, date: '2026-03-01' },
      { day: 730, date: '2027-03-01' },
      { day: 1095, date: '2028-02-29' },
    ]);
  });

  it('ticks a short Lease every three months, dropping a tick that would crowd Lease End', () => {
    const shortLease = { ...referenceLease, leaseStart: '2025-01-31', leaseEnd: '2025-10-15' };
    expect(buildLeaseChart(shortLease, []).ticks.map((t) => t.date)).toEqual([
      '2025-01-31',
      '2025-04-30',
      '2025-07-31',
      '2025-10-15',
    ]);
  });

  it('names the latest reading for the line-end label, and the Free Allowance for the legend', () => {
    const chart = buildLeaseChart(referenceLease, [
      { date: '2026-09-01', odometer: 25_000 },
      { date: '2025-04-10', odometer: 2_000 },
    ]);
    expect(chart.latest).toEqual({ day: 549, leaseKilometers: 25_000 });
    expect(chart.freeAllowance).toBe(45_000);
  });
});

describe('buildLeaseChart: readings that conflict with the Lease', () => {
  it('leaves out readings dated before Lease Start or below the Starting Reading', () => {
    const chart = buildLeaseChart({ ...referenceLease, leaseStart: '2025-04-01', startingReading: 1_000 }, [
      { date: '2025-03-20', odometer: 1_500 },
      { date: '2025-04-05', odometer: 900 },
      { date: '2025-04-10', odometer: 2_000 },
    ]);
    expect(readingsLine(chart)).toEqual([
      ['2025-04-01', 0],
      ['2025-04-10', 1_000],
    ]);
  });
});

describe('buildLeaseChart: zoom while readings cover little of the Lease', () => {
  it('zooms the time axis to whole months, at least twice the latest reading, so few readings are not squeezed', () => {
    // Latest reading on day 40: at least 90 days are shown, ending on a month boundary.
    const chart = buildLeaseChart(referenceLease, referenceReadings);
    expect(chart.ticks.map((t) => t.date)).toEqual(['2025-03-01', '2025-04-01', '2025-05-01', '2025-06-01']);
    expect(chart.lastDay).toBe(92);
  });

  it('ends the Ideal Line at the edge of the zoomed axis', () => {
    const chart = buildLeaseChart(referenceLease, referenceReadings);
    // 45,000 km × 92 / 1095 days
    expect(idealLine(chart).at(-1)).toEqual([92, expect.closeTo(3_780.82, 2)]);
    expect(chart.points.at(-1)?.date).toBe('2025-06-01');
  });

  it('steps the zoomed axis by three months for readings a few months in', () => {
    // Latest reading on day 136 → at least 272 days → 9 months.
    const chart = buildLeaseChart(referenceLease, [{ date: '2025-07-15', odometer: 8_000 }]);
    expect(chart.ticks.map((t) => t.date)).toEqual(['2025-03-01', '2025-06-01', '2025-09-01', '2025-12-01']);
  });

  it('shows the whole Lease once readings cover half of it', () => {
    const chart = buildLeaseChart(referenceLease, [{ date: '2026-09-01', odometer: 25_000 }]);
    expect(chart.lastDay).toBe(1095);
  });
});

describe('buildLeaseChart: kilometer axis', () => {
  it('ticks round kilometer values from 0 up past the highest plotted value', () => {
    // Zoomed: the Ideal Line ends at about 3,781 km.
    expect(buildLeaseChart(referenceLease, referenceReadings).kilometerTicks).toEqual([0, 1_000, 2_000, 3_000, 4_000]);
  });

  it('covers a reading above the Free Allowance', () => {
    const chart = buildLeaseChart(referenceLease, [{ date: '2028-04-01', odometer: 47_500 }]);
    expect(chart.kilometerTicks).toEqual([0, 15_000, 30_000, 45_000, 60_000]);
  });
});
