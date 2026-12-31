import { analyzeLease, type Lease, type OdometerReading } from '.';

// Synthetic reference fixture from the spec (never real lease values).
const referenceLease: Lease = {
  leaseStart: '2025-03-01',
  leaseEnd: '2028-02-29',
  freeAllowance: 45_000,
  overageRate: 0.5,
  startingReading: 0,
};
const referenceReadings: OdometerReading[] = [{ date: '2025-04-10', odometer: 2_000 }];

describe('analyzeLease', () => {
  it('counts Lease Start and Lease End as full days, across a leap day', () => {
    expect(analyzeLease(referenceLease, referenceReadings)?.leaseTerm).toBe(1096);
  });

  it('anchors to the latest reading: as-of date and Elapsed Days exclude the reading day', () => {
    const snapshot = analyzeLease(referenceLease, referenceReadings);
    expect(snapshot?.asOf).toBe('2025-04-10');
    expect(snapshot?.elapsedDays).toBe(40);
  });

  it('uses the latest-dated reading even when readings are unsorted', () => {
    const snapshot = analyzeLease(referenceLease, [
      { date: '2025-04-10', odometer: 2_000 },
      { date: '2025-03-20', odometer: 900 },
    ]);
    expect(snapshot?.asOf).toBe('2025-04-10');
  });

  it('counts whole days across Israeli DST transitions', () => {
    // Israel springs forward on 2025-03-28 and falls back on 2025-10-26.
    const snapshot = analyzeLease(referenceLease, [{ date: '2025-10-30', odometer: 5_000 }]);
    expect(snapshot?.elapsedDays).toBe(243);
  });

  it('reports Lease Kilometers and kilometers remaining in the Free Allowance', () => {
    const snapshot = analyzeLease(referenceLease, referenceReadings);
    expect(snapshot?.leaseKilometers).toBe(2_000);
    expect(snapshot?.remainingKilometers).toBe(43_000);
  });

  it('does not count kilometers before handover (non-zero Starting Reading)', () => {
    const snapshot = analyzeLease({ ...referenceLease, startingReading: 15 }, [
      { date: '2025-04-10', odometer: 2_015 },
    ]);
    expect(snapshot?.leaseKilometers).toBe(2_000);
    expect(snapshot?.remainingKilometers).toBe(43_000);
  });

  it('never reports negative kilometers remaining once the Free Allowance is used up', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2027-12-01', odometer: 46_000 }]);
    expect(snapshot?.remainingKilometers).toBe(0);
  });

  it('has no snapshot until there is an Odometer Reading', () => {
    expect(analyzeLease(referenceLease, [])).toBeUndefined();
  });

  it('reports percent of the Free Allowance used and percent of the Lease Term elapsed', () => {
    const snapshot = analyzeLease(referenceLease, referenceReadings);
    expect(snapshot?.percentAllowanceUsed).toBeCloseTo(4.444, 3); // 2,000 / 45,000
    expect(snapshot?.percentLeaseTermElapsed).toBeCloseTo(3.650, 3); // 40 / 1,096
  });

  it('reports zero elapsed on Lease Start day', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2025-03-01', odometer: 0 }]);
    expect(snapshot?.elapsedDays).toBe(0);
    expect(snapshot?.percentLeaseTermElapsed).toBe(0);
    expect(snapshot?.percentAllowanceUsed).toBe(0);
  });

  it('clamps Elapsed Days to the Lease Term for readings after Lease End', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2028-03-10', odometer: 47_000 }]);
    expect(snapshot?.elapsedDays).toBe(1096);
    expect(snapshot?.percentLeaseTermElapsed).toBe(100);
    expect(snapshot?.leaseKilometers).toBe(47_000);
    expect(snapshot?.percentAllowanceUsed).toBeCloseTo(104.444, 3);
  });
});
