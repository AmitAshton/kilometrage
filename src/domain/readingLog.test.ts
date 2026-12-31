import { addReading, deleteReading, editReading, type Lease, type OdometerReading } from '.';

// Synthetic reference fixture from the spec (never real lease values).
const lease: Lease = {
  leaseStart: '2025-03-01',
  leaseEnd: '2028-02-29',
  freeAllowance: 45_000,
  overageRate: 0.5,
  startingReading: 0,
};

describe('addReading', () => {
  it('adds the first reading to an empty log', () => {
    expect(addReading(lease, [], { date: '2025-04-10', odometer: 2_000 })).toEqual({
      ok: true,
      log: [{ date: '2025-04-10', odometer: 2_000 }],
    });
  });

  it('inserts a back-dated reading in date order', () => {
    const log: OdometerReading[] = [
      { date: '2025-03-20', odometer: 900 },
      { date: '2025-05-01', odometer: 3_000 },
    ];
    expect(addReading(lease, log, { date: '2025-04-10', odometer: 2_000 })).toEqual({
      ok: true,
      log: [
        { date: '2025-03-20', odometer: 900 },
        { date: '2025-04-10', odometer: 2_000 },
        { date: '2025-05-01', odometer: 3_000 },
      ],
    });
  });

  it('does not modify the log it was given', () => {
    const log: OdometerReading[] = [{ date: '2025-03-20', odometer: 900 }];
    addReading(lease, log, { date: '2025-04-10', odometer: 2_000 });
    expect(log).toEqual([{ date: '2025-03-20', odometer: 900 }]);
  });

  it('rejects a second reading on the same date', () => {
    const log: OdometerReading[] = [{ date: '2025-04-10', odometer: 2_000 }];
    expect(addReading(lease, log, { date: '2025-04-10', odometer: 2_100 })).toEqual({
      ok: false,
      error: { kind: 'duplicate-date' },
    });
  });

  it('rejects a reading dated before Lease Start', () => {
    expect(addReading(lease, [], { date: '2025-02-28', odometer: 0 })).toEqual({
      ok: false,
      error: { kind: 'before-lease-start' },
    });
  });

  it('accepts a reading on Lease Start day', () => {
    expect(addReading(lease, [], { date: '2025-03-01', odometer: 0 }).ok).toBe(true);
  });

  it('rejects a reading below the Starting Reading', () => {
    const handedOverAt120 = { ...lease, startingReading: 120 };
    expect(addReading(handedOverAt120, [], { date: '2025-03-05', odometer: 119 })).toEqual({
      ok: false,
      error: { kind: 'below-starting-reading' },
    });
    expect(addReading(handedOverAt120, [], { date: '2025-03-05', odometer: 120 }).ok).toBe(true);
  });

  it('rejects a reading lower than an earlier-dated reading, naming that reading', () => {
    const log: OdometerReading[] = [
      { date: '2025-03-20', odometer: 900 },
      { date: '2025-04-10', odometer: 2_000 },
    ];
    expect(addReading(lease, log, { date: '2025-05-01', odometer: 1_999 })).toEqual({
      ok: false,
      error: { kind: 'non-monotonic', conflict: 'below-earlier', reading: { date: '2025-04-10', odometer: 2_000 } },
    });
  });

  it('rejects a back-dated reading higher than a later-dated reading, naming that reading', () => {
    const log: OdometerReading[] = [
      { date: '2025-03-20', odometer: 900 },
      { date: '2025-04-10', odometer: 2_000 },
      { date: '2025-05-01', odometer: 3_000 },
    ];
    expect(addReading(lease, log, { date: '2025-03-25', odometer: 2_001 })).toEqual({
      ok: false,
      error: { kind: 'non-monotonic', conflict: 'above-later', reading: { date: '2025-04-10', odometer: 2_000 } },
    });
  });

  it('accepts a reading equal to its neighbours (the car did not move)', () => {
    const log: OdometerReading[] = [
      { date: '2025-03-20', odometer: 900 },
      { date: '2025-04-10', odometer: 900 },
    ];
    expect(addReading(lease, log, { date: '2025-04-01', odometer: 900 }).ok).toBe(true);
  });
});

describe('editReading', () => {
  const log: OdometerReading[] = [
    { date: '2025-03-20', odometer: 900 },
    { date: '2025-04-10', odometer: 2_000 },
    { date: '2025-05-01', odometer: 3_000 },
  ];

  it('corrects the value of a reading, keeping its date', () => {
    expect(editReading(lease, log, '2025-04-10', { date: '2025-04-10', odometer: 2_200 })).toEqual({
      ok: true,
      log: [
        { date: '2025-03-20', odometer: 900 },
        { date: '2025-04-10', odometer: 2_200 },
        { date: '2025-05-01', odometer: 3_000 },
      ],
    });
  });

  it('rejects an edit that would break monotonicity', () => {
    expect(editReading(lease, log, '2025-04-10', { date: '2025-04-10', odometer: 3_500 })).toEqual({
      ok: false,
      error: { kind: 'non-monotonic', conflict: 'above-later', reading: { date: '2025-05-01', odometer: 3_000 } },
    });
  });

  it('moves a reading to a new date and keeps the log sorted', () => {
    expect(editReading(lease, log, '2025-05-01', { date: '2025-04-01', odometer: 1_500 })).toEqual({
      ok: true,
      log: [
        { date: '2025-03-20', odometer: 900 },
        { date: '2025-04-01', odometer: 1_500 },
        { date: '2025-04-10', odometer: 2_000 },
      ],
    });
  });

  it('rejects moving a reading onto the date of another reading', () => {
    expect(editReading(lease, log, '2025-05-01', { date: '2025-04-10', odometer: 3_000 })).toEqual({
      ok: false,
      error: { kind: 'duplicate-date' },
    });
  });

  it('rejects editing a reading that is not in the log', () => {
    expect(editReading(lease, log, '2025-04-11', { date: '2025-04-11', odometer: 2_100 })).toEqual({
      ok: false,
      error: { kind: 'reading-not-found' },
    });
  });
});

describe('deleteReading', () => {
  const log: OdometerReading[] = [
    { date: '2025-03-20', odometer: 900 },
    { date: '2025-04-10', odometer: 2_000 },
    { date: '2025-05-01', odometer: 3_000 },
  ];

  it('removes the reading on the given date', () => {
    expect(deleteReading(log, '2025-04-10')).toEqual({
      ok: true,
      log: [
        { date: '2025-03-20', odometer: 900 },
        { date: '2025-05-01', odometer: 3_000 },
      ],
    });
  });

  it('can remove the only reading', () => {
    expect(deleteReading([{ date: '2025-03-20', odometer: 900 }], '2025-03-20')).toEqual({ ok: true, log: [] });
  });

  it('rejects deleting a reading that is not in the log', () => {
    expect(deleteReading(log, '2025-04-11')).toEqual({ ok: false, error: { kind: 'reading-not-found' } });
  });
});
