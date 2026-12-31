import type { BackupError } from '../storage';
import { formatDate } from '../format';
import { readingLogErrorMessage } from './readingLogErrorMessage';

/** Hebrew copy for each reason a backup file is rejected. */
export function backupErrorMessage(error: BackupError): string {
  switch (error.kind) {
    case 'malformed-json':
      return 'הקובץ אינו קובץ גיבוי תקין.';
    case 'unsupported-version':
      return 'גרסת קובץ הגיבוי אינה נתמכת. ייתכן שהקובץ נוצר בגרסה חדשה יותר של האפליקציה.';
    case 'invalid-document':
    case 'invalid-lease':
      return 'קובץ הגיבוי פגום או חסרים בו נתונים.';
    case 'invalid-reading':
      return error.error.kind === 'duplicate-date'
        ? `בקובץ הגיבוי יש שתי קריאות בתאריך ${formatDate(error.reading.date)}.`
        : `קריאה בקובץ הגיבוי אינה תקינה (${formatDate(error.reading.date)}): ${readingLogErrorMessage(error.error)}`;
  }
}
