import { parse, serialize, type AppState } from '.';

// Synthetic values only (the repo is public).
const state: AppState = {
  lease: {
    leaseStart: '2025-03-01',
    leaseEnd: '2028-02-29',
    freeAllowance: 45_000,
    overageRate: 0.5,
    startingReading: 0,
  },
  readings: [
    { date: '2025-03-20', odometer: 900 },
    { date: '2025-04-10', odometer: 2_000 },
  ],
};

describe('storage document', () => {
  it('round-trips the Lease and readings through serialize and parse', () => {
    expect(parse(serialize(state))).toEqual({ ok: true, state });
  });

  it('rejects text that is not JSON', () => {
    expect(parse('{not json')).toEqual({ ok: false, error: { kind: 'malformed-json' } });
  });

  it('rejects a document from an unknown version', () => {
    const text = JSON.stringify({ version: 99, lease: state.lease, readings: state.readings });
    expect(parse(text)).toEqual({ ok: false, error: { kind: 'unsupported-version', version: 99 } });
  });

  it('rejects a document without a version', () => {
    const text = JSON.stringify({ lease: state.lease, readings: state.readings });
    expect(parse(text)).toEqual({
      ok: false,
      error: { kind: 'unsupported-version', version: undefined },
    });
  });

  const withVersion = (doc: object) => JSON.stringify({ version: 1, ...doc });
  const { freeAllowance: _omitted, ...leaseWithoutAllowance } = state.lease;

  it.each([
    ['the Lease', withVersion({ readings: state.readings }), 'lease'],
    ['the readings', withVersion({ lease: state.lease }), 'readings'],
    [
      'a Lease field',
      withVersion({ lease: leaseWithoutAllowance, readings: state.readings }),
      'lease.freeAllowance',
    ],
    [
      'a valid Lease date',
      withVersion({ lease: { ...state.lease, leaseEnd: '29/02/2028' }, readings: state.readings }),
      'lease.leaseEnd',
    ],
    [
      'a numeric reading value',
      withVersion({ lease: state.lease, readings: [{ date: '2025-04-10', odometer: '2000' }] }),
      'readings[0].odometer',
    ],
    [
      'a reading date',
      withVersion({ lease: state.lease, readings: [{ odometer: 2_000 }] }),
      'readings[0].date',
    ],
  ])('rejects a document missing %s', (_what, text, field) => {
    expect(parse(text)).toEqual({ ok: false, error: { kind: 'invalid-document', field } });
  });

  it('rejects a document that is not an object', () => {
    expect(parse('null')).toEqual({ ok: false, error: { kind: 'unsupported-version', version: undefined } });
  });
});
