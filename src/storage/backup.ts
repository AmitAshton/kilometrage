import { addReading, validateLease, type CalendarDate, type OdometerReading, type ReadingLogError } from '../domain';
import { parse, type AppState, type ParseError } from './document';

export type BackupError =
  | ParseError
  /** The Lease parameters break a Lease rule. */
  | { kind: 'invalid-lease' }
  /** A reading breaks a Readings Log rule; `error` is the rejection the log would give. */
  | { kind: 'invalid-reading'; reading: OdometerReading; error: ReadingLogError };

export type BackupResult = { ok: true; state: AppState } | { ok: false; error: BackupError };

/**
 * Reads an exported backup file's text. The Lease must pass the Lease rules and
 * every reading the Readings Log rules; the caller replaces stored data only on `ok`.
 */
export function readBackup(text: string): BackupResult {
  const result = parse(text);
  if (!result.ok) return result;
  const { lease, readings } = result.state;
  if (validateLease(lease).length > 0) return { ok: false, error: { kind: 'invalid-lease' } };
  // Replay the readings through the Readings Log, oldest first, so every rule applies.
  let log: OdometerReading[] = [];
  for (const reading of [...readings].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
    const added = addReading(lease, log, reading);
    if (!added.ok) return { ok: false, error: { kind: 'invalid-reading', reading, error: added.error } };
    log = added.log;
  }
  return { ok: true, state: { lease, readings: log } };
}

export function backupFileName(date: CalendarDate): string {
  return `kilometrage-backup-${date}.json`;
}
