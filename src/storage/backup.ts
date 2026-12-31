import { validateLease, type CalendarDate } from '../domain';
import { parse, type AppState, type ParseError } from './document';

export type BackupResult = { ok: true; state: AppState } | { ok: false; message: string };

const MESSAGES: Record<ParseError['kind'], string> = {
  'malformed-json': 'הקובץ אינו קובץ גיבוי תקין.',
  'unsupported-version': 'גרסת קובץ הגיבוי אינה נתמכת. ייתכן שהקובץ נוצר בגרסה חדשה יותר של האפליקציה.',
  'invalid-document': 'קובץ הגיבוי פגום או חסרים בו נתונים.',
};

/**
 * Reads an exported backup file's text. Errors carry a Hebrew message ready
 * to show; the caller replaces stored data only on `ok`.
 */
export function readBackup(text: string): BackupResult {
  const result = parse(text);
  if (!result.ok) return { ok: false, message: MESSAGES[result.error.kind] };
  if (validateLease(result.state.lease).length > 0) {
    return { ok: false, message: MESSAGES['invalid-document'] };
  }
  return result;
}

export function backupFileName(date: CalendarDate): string {
  return `kilometrage-backup-${date}.json`;
}
