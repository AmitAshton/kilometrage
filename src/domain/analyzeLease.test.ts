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

  it('fills the allowance meter to at most 100% once the Free Allowance is used up', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2028-03-10', odometer: 47_000 }]);
    expect(snapshot?.meterPercentAllowanceUsed).toBe(100);
  });

  it('fills the allowance meter with the percent used while under the Free Allowance', () => {
    expect(analyzeLease(referenceLease, referenceReadings)?.meterPercentAllowanceUsed).toBeCloseTo(4.444, 3);
  });
});

describe('analyzeLease: pace and projection', () => {
  it('reports Current Pace in km/day and km/month (average month of 365.25 / 12 days)', () => {
    const snapshot = analyzeLease(referenceLease, referenceReadings);
    expect(snapshot?.currentPace?.kmPerDay).toBeCloseTo(50.0, 6);
    expect(snapshot?.currentPace?.kmPerMonth).toBeCloseTo(1521.875, 3);
  });

  it('reports Target Pace over the whole Lease Term', () => {
    const snapshot = analyzeLease(referenceLease, referenceReadings);
    expect(snapshot?.targetPace.kmPerDay).toBeCloseTo(41.06, 2); // 45,000 / 1,096
    expect(snapshot?.targetPace.kmPerMonth).toBeCloseTo(1249.71, 1);
  });

  it('reports Remaining Target Pace from the latest reading to Lease End', () => {
    const snapshot = analyzeLease(referenceLease, referenceReadings);
    expect(snapshot?.remainingTargetPace?.kmPerDay).toBeCloseTo(40.72, 2); // 43,000 / 1,056
  });

  it('needs zero Remaining Target Pace once the Free Allowance is used up', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2027-12-01', odometer: 46_000 }]);
    expect(snapshot?.remainingTargetPace?.kmPerDay).toBe(0);
  });

  it('projects Lease Kilometers at Lease End and the Overage Cost when over the Free Allowance', () => {
    const snapshot = analyzeLease(referenceLease, referenceReadings);
    expect(snapshot?.projectedKilometers).toBeCloseTo(54_800, 6);
    expect(snapshot?.outcome).toEqual({ kind: 'overage', overageKilometers: expect.closeTo(9_800, 6), overageCost: expect.closeTo(4_900, 6) });
  });

  it('reports Spare Kilometers instead of an Overage when projected under the Free Allowance', () => {
    // 1,200 km in 40 days = 30 km/day → 32,880 km projected.
    const snapshot = analyzeLease(referenceLease, [{ date: '2025-04-10', odometer: 1_200 }]);
    expect(snapshot?.projectedKilometers).toBeCloseTo(32_880, 6);
    expect(snapshot?.outcome).toEqual({ kind: 'spare', spareKilometers: expect.closeTo(12_120, 6) });
  });

  it('reports the Allowance Exhaustion Date at the Current Pace', () => {
    const snapshot = analyzeLease(referenceLease, referenceReadings);
    expect(snapshot?.allowanceExhaustionDate).toBe('2027-08-18'); // Lease Start + 900 days
  });

  it('rounds the Allowance Exhaustion Date up to the first day the Free Allowance is reached', () => {
    // 1,877 km in 40 days → 45,000 × 40 / 1,877 = 958.98 days → day 959.
    const snapshot = analyzeLease(referenceLease, [{ date: '2025-04-10', odometer: 1_877 }]);
    expect(snapshot?.allowanceExhaustionDate).toBe('2027-10-16');
  });

  it('has no Allowance Exhaustion Date when the Free Allowance would last past Lease End', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2025-04-10', odometer: 1_200 }]);
    expect(snapshot?.allowanceExhaustionDate).toBeUndefined();
  });

  it('hides Current Pace, projection and Pace Status on zero Elapsed Days, keeping the targets', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2025-03-01', odometer: 30 }]);
    expect(snapshot?.currentPace).toBeUndefined();
    expect(snapshot?.projectedKilometers).toBeUndefined();
    expect(snapshot?.outcome).toBeUndefined();
    expect(snapshot?.allowanceExhaustionDate).toBeUndefined();
    expect(snapshot?.paceStatus).toBeUndefined();
    expect(snapshot?.targetPace.kmPerDay).toBeCloseTo(41.06, 2);
    expect(snapshot?.remainingTargetPace?.kmPerDay).toBeCloseTo(41.03, 2); // 44,970 / 1,096
  });

  it('has no Allowance Exhaustion Date at zero Current Pace, and the whole Free Allowance spare', () => {
    const snapshot = analyzeLease({ ...referenceLease, startingReading: 15 }, [{ date: '2025-04-10', odometer: 15 }]);
    expect(snapshot?.currentPace?.kmPerDay).toBe(0);
    expect(snapshot?.allowanceExhaustionDate).toBeUndefined();
    expect(snapshot?.projectedKilometers).toBe(0);
    expect(snapshot?.outcome).toEqual({ kind: 'spare', spareKilometers: 45_000 });
  });

  it('reports Pace Status well over for the reference fixture (50.0 vs 41.06 km/day)', () => {
    expect(analyzeLease(referenceLease, referenceReadings)?.paceStatus).toBe('well-over');
  });

  describe('Pace Status boundaries', () => {
    // 100-day Lease Term, 10,000 km Free Allowance → Target Pace exactly 100 km/day; 10 Elapsed Days.
    const hundredDayLease: Lease = { ...referenceLease, leaseStart: '2025-01-01', leaseEnd: '2025-04-10', freeAllowance: 10_000 };
    const statusAt = (odometer: number) =>
      analyzeLease(hundredDayLease, [{ date: '2025-01-11', odometer }])?.paceStatus;

    it('is on track below and exactly at Target Pace', () => {
      expect(statusAt(900)).toBe('on-track');
      expect(statusAt(1_000)).toBe('on-track');
    });

    it('is slightly over just above Target Pace and up to exactly 5% above', () => {
      expect(statusAt(1_001)).toBe('slightly-over');
      expect(statusAt(1_050)).toBe('slightly-over');
    });

    it('is well over more than 5% above Target Pace', () => {
      expect(statusAt(1_051)).toBe('well-over');
    });
  });

  it('reports actual rather than projected kilometers for a reading after Lease End', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2028-03-10', odometer: 47_000 }]);
    expect(snapshot?.leaseEnded).toBe(true);
    expect(snapshot?.projectedKilometers).toBe(47_000);
    expect(snapshot?.outcome).toEqual({ kind: 'overage', overageKilometers: 2_000, overageCost: 1_000 });
    expect(snapshot?.remainingTargetPace).toBeUndefined();
    expect(snapshot?.currentPace?.kmPerDay).toBeCloseTo(42.88, 2); // 47,000 / 1,096
  });

  it('still projects on the Lease End day itself', () => {
    const snapshot = analyzeLease(referenceLease, [{ date: '2028-02-29', odometer: 43_800 }]);
    expect(snapshot?.leaseEnded).toBe(false);
    expect(snapshot?.projectedKilometers).toBeCloseTo(43_840, 6); // 40 km/day × 1,096
    expect(snapshot?.remainingTargetPace?.kmPerDay).toBeCloseTo(1_200, 6); // 1,200 km left in 1 day
  });

  it('reports zero Spare Kilometers, not an Overage, when projected exactly at the Free Allowance', () => {
    const hundredDayLease: Lease = { ...referenceLease, leaseStart: '2025-01-01', leaseEnd: '2025-04-10', freeAllowance: 10_000 };
    const snapshot = analyzeLease(hundredDayLease, [{ date: '2025-01-11', odometer: 1_000 }]);
    expect(snapshot?.outcome).toEqual({ kind: 'spare', spareKilometers: 0 });
    expect(Object.is(snapshot?.outcome?.kind === 'spare' && snapshot.outcome.spareKilometers, 0)).toBe(true);
  });

  it('never produces Infinity or NaN, at any point in the Lease', () => {
    const numbersIn = (value: unknown): number[] =>
      typeof value === 'number'
        ? [value]
        : value && typeof value === 'object'
          ? Object.values(value).flatMap(numbersIn)
          : [];
    const edgeReadings: OdometerReading[] = [
      { date: '2025-03-01', odometer: 0 }, // Lease Start day
      { date: '2025-03-02', odometer: 0 }, // zero Current Pace
      { date: '2028-02-29', odometer: 45_000 }, // Lease End day, exactly at the Free Allowance
      { date: '2028-03-01', odometer: 45_000 }, // the day after Lease End
      { date: '2031-01-01', odometer: 90_000 }, // long after Lease End
    ];
    for (const reading of edgeReadings) {
      const snapshot = analyzeLease(referenceLease, [reading]);
      for (const n of numbersIn(snapshot)) expect(Number.isFinite(n), JSON.stringify(reading)).toBe(true);
    }
  });
});

describe('analyzeLease: Recent Pace', () => {
  const recentPaceOf = (readings: OdometerReading[]) => analyzeLease(referenceLease, readings)?.recentPace;

  it('is the km/day between the earliest recent reading and the latest one', () => {
    // 600 km over the 10 days from 2025-04-01 to 2025-04-11.
    const recentPace = recentPaceOf([
      { date: '2025-04-01', odometer: 1_400 },
      { date: '2025-04-11', odometer: 2_000 },
    ]);
    expect(recentPace?.kmPerDay).toBe(60);
    expect(recentPace?.kmPerMonth).toBeCloseTo(1_826.25, 6); // 60 × 365.25 / 12
  });

  it('is absent with a single reading', () => {
    expect(recentPaceOf([{ date: '2025-04-10', odometer: 2_000 }])).toBeUndefined();
  });

  it('is present once the readings span exactly 7 days', () => {
    expect(
      recentPaceOf([
        { date: '2025-04-03', odometer: 1_650 },
        { date: '2025-04-10', odometer: 2_000 },
      ])?.kmPerDay,
    ).toBe(50); // 350 km over 7 days
  });

  it('is absent when the readings span under 7 days', () => {
    expect(
      recentPaceOf([
        { date: '2025-04-04', odometer: 1_700 },
        { date: '2025-04-10', odometer: 2_000 },
      ]),
    ).toBeUndefined();
  });

  describe('30-day window edge', () => {
    // Latest reading 2025-05-31; 30 days before it is 2025-05-01.
    const latest: OdometerReading = { date: '2025-05-31', odometer: 3_000 };

    it('starts from a reading exactly 30 days before the latest', () => {
      expect(
        recentPaceOf([
          { date: '2025-04-30', odometer: 0 },
          { date: '2025-05-01', odometer: 1_500 },
          { date: '2025-05-15', odometer: 2_200 },
          latest,
        ])?.kmPerDay,
      ).toBe(50); // 1,500 km over 30 days
    });

    it('ignores a reading 31 days before the latest', () => {
      expect(
        recentPaceOf([
          { date: '2025-04-30', odometer: 0 },
          { date: '2025-05-11', odometer: 2_200 },
          latest,
        ])?.kmPerDay,
      ).toBe(40); // 800 km over 20 days
    });

    it('is absent when the only recent reading is under 7 days before the latest', () => {
      expect(
        recentPaceOf([
          { date: '2025-04-01', odometer: 0 },
          { date: '2025-05-27', odometer: 2_800 },
          latest,
        ]),
      ).toBeUndefined();
    });

    it('works on unsorted readings', () => {
      expect(
        recentPaceOf([latest, { date: '2025-05-11', odometer: 2_200 }, { date: '2025-04-30', odometer: 0 }])
          ?.kmPerDay,
      ).toBe(40);
    });
  });
});

describe('analyzeLease: readings that conflict with the Lease', () => {
  it('ignores readings below the Starting Reading', () => {
    // The Starting Reading was raised in Settings after these readings were logged.
    const snapshot = analyzeLease({ ...referenceLease, startingReading: 3_000 }, [
      { date: '2025-05-10', odometer: 2_000 },
      { date: '2025-05-20', odometer: 4_000 },
    ]);
    expect(snapshot?.leaseKilometers).toBe(1_000);
    expect(snapshot?.recentPace).toBeUndefined();
  });

  it('ignores readings dated before Lease Start', () => {
    // Lease Start was moved later in Settings.
    const snapshot = analyzeLease({ ...referenceLease, leaseStart: '2025-04-01' }, [
      { date: '2025-03-20', odometer: 900 },
      { date: '2025-04-11', odometer: 2_000 },
    ]);
    expect(snapshot?.elapsedDays).toBe(10);
    expect(snapshot?.leaseKilometers).toBe(2_000);
    expect(snapshot?.recentPace).toBeUndefined();
  });

  it('has no snapshot when every reading conflicts', () => {
    const snapshot = analyzeLease({ ...referenceLease, startingReading: 3_000 }, referenceReadings);
    expect(snapshot).toBeUndefined();
  });
});
