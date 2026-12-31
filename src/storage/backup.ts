import { byDate, validateLease, type CalendarDate, type OdometerReading, type ReadingLogError } from '../domain';
import { parse, type AppState, type ParseError } from './document';

export type BackupError =
  | ParseError
  /** The Lease parameters break a Lease rule. */
  | { kind: 'invalid-lease' }
  /**
   * A reading shares its date with another, or is below an earlier one. Conflicting
   * Readings (before Lease Start, below the Starting Reading) are accepted: Settings
   * keeps them, so an export must import again.
   */
  | {
      kind: 'invalid-reading';
      reading: OdometerReading;
      error: Extract<ReadingLogError, { kind: 'duplicate-date' | 'non-monotonic' }>;
    };

export type BackupResult = { ok: true; state: AppState } | { ok: false; error: BackupError };

/**
 * Reads an exported backup file's text. The Lease must pass the Lease rules, and the
 * readings must have distinct dates and never go down; the caller replaces stored data only on `ok`.
 */
export function readBackup(text: string): BackupResult {
  const result = parse(text);
  if (!result.ok) return result;
  const { lease, readings } = result.state;
  if (validateLease(lease).length > 0) return { ok: false, error: { kind: 'invalid-lease' } };
  const log = [...readings].sort(byDate);
  for (let i = 1; i < log.length; i++) {
    const [earlier, reading] = [log[i - 1], log[i]];
    if (reading.date === earlier.date) {
      return { ok: false, error: { kind: 'invalid-reading', reading, error: { kind: 'duplicate-date' } } };
    }
    if (reading.odometer < earlier.odometer) {
      const error = { kind: 'non-monotonic', conflict: 'below-earlier', reading: earlier } as const;
      return { ok: false, error: { kind: 'invalid-reading', reading, error } };
    }
  }
  return { ok: true, state: { lease, readings: log } };
}

export function backupFileName(date: CalendarDate): string {
  return `kilometrage-backup-${date}.json`;
}
