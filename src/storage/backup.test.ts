import { backupFileName, readBackup, serialize, type AppState } from '.';

// Synthetic values only (the repo is public).
const state: AppState = {
  lease: {
    leaseStart: '2025-03-01',
    leaseEnd: '2028-02-29',
    freeAllowance: 45_000,
    overageRate: 0.5,
    startingReading: 0,
  },
  readings: [{ date: '2025-04-10', odometer: 2_000 }],
};

describe('backup', () => {
  it('restores the state from an exported file', () => {
    expect(readBackup(serialize(state))).toEqual({ ok: true, state });
  });

  it('rejects a file that is not JSON', () => {
    expect(readBackup('hello')).toEqual({ ok: false, error: { kind: 'malformed-json' } });
  });

  it('rejects a file from an unknown version', () => {
    const text = JSON.stringify({ version: 2, lease: state.lease, readings: state.readings });
    expect(readBackup(text)).toEqual({ ok: false, error: { kind: 'unsupported-version', version: 2 } });
  });

  it('rejects a file with missing fields', () => {
    const text = JSON.stringify({ version: 1, lease: state.lease });
    expect(readBackup(text)).toEqual({ ok: false, error: { kind: 'invalid-document', field: 'readings' } });
  });

  it('rejects a file whose Lease parameters break the rules', () => {
    const text = serialize({ ...state, lease: { ...state.lease, leaseEnd: '2024-01-01' } });
    expect(readBackup(text)).toEqual({ ok: false, error: { kind: 'invalid-lease' } });
  });

  const withReadings = (readings: AppState['readings']) => serialize({ ...state, readings });

  it('rejects a reading dated before Lease Start', () => {
    const reading = { date: '2025-02-10', odometer: 100 };
    expect(readBackup(withReadings([reading]))).toEqual({
      ok: false,
      error: { kind: 'invalid-reading', reading, error: { kind: 'before-lease-start' } },
    });
  });

  it('rejects a reading below the Starting Reading', () => {
    const text = serialize({ ...state, lease: { ...state.lease, startingReading: 5_000 } });
    expect(readBackup(text)).toEqual({
      ok: false,
      error: { kind: 'invalid-reading', reading: state.readings[0], error: { kind: 'below-starting-reading' } },
    });
  });

  it('rejects two readings on the same date', () => {
    const text = withReadings([
      { date: '2025-04-10', odometer: 2_000 },
      { date: '2025-04-10', odometer: 2_100 },
    ]);
    expect(readBackup(text)).toMatchObject({ ok: false, error: { kind: 'invalid-reading', error: { kind: 'duplicate-date' } } });
  });

  it('rejects readings whose odometer goes down over time', () => {
    const text = withReadings([
      { date: '2025-05-01', odometer: 1_500 },
      { date: '2025-04-10', odometer: 2_000 },
    ]);
    expect(readBackup(text)).toMatchObject({
      ok: false,
      error: { kind: 'invalid-reading', error: { kind: 'non-monotonic' } },
    });
  });

  it('accepts readings listed in any order', () => {
    const readings = [
      { date: '2025-05-01', odometer: 3_000 },
      { date: '2025-04-10', odometer: 2_000 },
    ];
    expect(readBackup(withReadings(readings))).toEqual({ ok: true, state: { ...state, readings: [readings[1], readings[0]] } });
  });

  it('names the export file after the given date', () => {
    expect(backupFileName('2026-07-15')).toBe('kilometrage-backup-2026-07-15.json');
  });
});
