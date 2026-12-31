import type { OdometerReading, ReadingLogError } from '../domain';
import { ReadingForm } from './ReadingForm';

interface FirstReadingScreenProps {
  onSubmit: (reading: OdometerReading) => ReadingLogError | undefined;
}

export function FirstReadingScreen({ onSubmit }: FirstReadingScreenProps) {
  return (
    <section aria-labelledby="first-reading-title" className="screen">
      <h2 id="first-reading-title">קריאת מונה ראשונה</h2>
      <p className="screen-intro">הזינו את המרחק הכולל שמופיע באפליקציית הרכב.</p>
      <ReadingForm submitLabel="שמירה" onSubmit={onSubmit} />
    </section>
  );
}
