import type { ReadingLogError } from '../domain';
import { formatDate, formatKm } from '../format';

/** Hebrew copy for each reading-log rejection. */
export function readingLogErrorMessage(error: ReadingLogError): string {
  switch (error.kind) {
    case 'duplicate-date':
      return 'כבר קיימת קריאה בתאריך הזה. אפשר לערוך אותה ביומן הקריאות.';
    case 'before-lease-start':
      return 'התאריך מוקדם מתחילת הליסינג.';
    case 'below-starting-reading':
      return 'הקריאה נמוכה מקריאת המונה ההתחלתית.';
    case 'reading-not-found':
      return 'הקריאה לא נמצאה ביומן.';
    case 'non-monotonic': {
      const { date, odometer } = error.reading;
      const neighbour = `${formatKm(odometer)} ק״מ ב־${formatDate(date)}`;
      return error.conflict === 'below-earlier'
        ? `הקריאה נמוכה מקריאה מוקדמת יותר (${neighbour}).`
        : `הקריאה גבוהה מקריאה מאוחרת יותר (${neighbour}).`;
    }
  }
}
