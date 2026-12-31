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

  it('rejects a file that is not JSON, in Hebrew', () => {
    expect(readBackup('hello')).toEqual({ ok: false, message: 'הקובץ אינו קובץ גיבוי תקין.' });
  });

  it('rejects a file from an unknown version, in Hebrew', () => {
    const text = JSON.stringify({ version: 2, lease: state.lease, readings: state.readings });
    expect(readBackup(text)).toEqual({
      ok: false,
      message: 'גרסת קובץ הגיבוי אינה נתמכת. ייתכן שהקובץ נוצר בגרסה חדשה יותר של האפליקציה.',
    });
  });

  it('rejects a file with missing fields, in Hebrew', () => {
    const text = JSON.stringify({ version: 1, lease: state.lease });
    expect(readBackup(text)).toEqual({ ok: false, message: 'קובץ הגיבוי פגום או חסרים בו נתונים.' });
  });

  it('rejects a file whose Lease parameters break the rules', () => {
    const text = serialize({ ...state, lease: { ...state.lease, leaseEnd: '2024-01-01' } });
    expect(readBackup(text)).toEqual({ ok: false, message: 'קובץ הגיבוי פגום או חסרים בו נתונים.' });
  });

  it('names the export file after the given date', () => {
    expect(backupFileName('2026-07-15')).toBe('kilometrage-backup-2026-07-15.json');
  });
});
