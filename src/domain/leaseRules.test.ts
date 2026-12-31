import { findReadingConflicts, validateLease, type Lease } from '.';

// Synthetic reference fixture (never real lease values).
const lease: Lease = {
  leaseStart: '2025-03-01',
  leaseEnd: '2028-02-29',
  freeAllowance: 45_000,
  overageRate: 0.5,
  startingReading: 0,
};

describe('validateLease', () => {
  it('accepts valid Lease parameters', () => {
    expect(validateLease(lease)).toEqual([]);
  });

  it('rejects a Lease End before Lease Start', () => {
    expect(validateLease({ ...lease, leaseEnd: '2025-02-28' })).toEqual([{ kind: 'lease-end-before-start' }]);
  });

  it('accepts a one-day Lease (Lease End on Lease Start)', () => {
    expect(validateLease({ ...lease, leaseEnd: '2025-03-01' })).toEqual([]);
  });

  it.each([
    ['zero', 0],
    ['negative', -100],
    ['fractional', 45_000.5],
    ['not a number', Number.NaN],
  ])('rejects a Free Allowance that is %s', (_what, freeAllowance) => {
    expect(validateLease({ ...lease, freeAllowance })).toEqual([{ kind: 'invalid-free-allowance' }]);
  });

  it.each([
    ['negative', -0.5],
    ['not a number', Number.NaN],
  ])('rejects an Overage Rate that is %s', (_what, overageRate) => {
    expect(validateLease({ ...lease, overageRate })).toEqual([{ kind: 'invalid-overage-rate' }]);
  });

  it('accepts a zero Overage Rate', () => {
    expect(validateLease({ ...lease, overageRate: 0 })).toEqual([]);
  });

  it.each([
    ['negative', -1],
    ['not a number', Number.NaN],
  ])('rejects a Starting Reading that is %s', (_what, startingReading) => {
    expect(validateLease({ ...lease, startingReading })).toEqual([{ kind: 'invalid-starting-reading' }]);
  });

  it('reports every broken rule at once', () => {
    expect(validateLease({ ...lease, leaseEnd: '2024-01-01', freeAllowance: 0 })).toEqual([
      { kind: 'lease-end-before-start' },
      { kind: 'invalid-free-allowance' },
    ]);
  });
});

describe('findReadingConflicts', () => {
  const readings = [
    { date: '2025-03-20', odometer: 900 },
    { date: '2025-04-10', odometer: 2_000 },
  ];

  it('finds none when every reading fits the Lease', () => {
    expect(findReadingConflicts(lease, readings)).toEqual([]);
  });

  it('reports readings dated before a moved Lease Start', () => {
    expect(findReadingConflicts({ ...lease, leaseStart: '2025-04-01' }, readings)).toEqual([
      { reading: { date: '2025-03-20', odometer: 900 }, kind: 'before-lease-start' },
    ]);
  });

  it('reports readings below a raised Starting Reading', () => {
    expect(findReadingConflicts({ ...lease, startingReading: 1_000 }, readings)).toEqual([
      { reading: { date: '2025-03-20', odometer: 900 }, kind: 'below-starting-reading' },
    ]);
  });

  it('reports a reading once, for the first rule it breaks', () => {
    expect(
      findReadingConflicts({ ...lease, leaseStart: '2025-04-01', startingReading: 1_000 }, readings),
    ).toEqual([{ reading: { date: '2025-03-20', odometer: 900 }, kind: 'before-lease-start' }]);
  });
});
