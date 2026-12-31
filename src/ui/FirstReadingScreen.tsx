import { useState, type FormEvent } from 'react';
import { today } from '../clock';
import type { Lease, OdometerReading } from '../domain';

interface FirstReadingScreenProps {
  lease: Lease;
  onSubmit: (reading: OdometerReading) => void;
}

export function FirstReadingScreen({ lease, onSubmit }: FirstReadingScreenProps) {
  const [date, setDate] = useState(today());
  const [odometer, setOdometer] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit({ date, odometer: Number(odometer) });
  }

  return (
    <section aria-labelledby="first-reading-title" className="screen">
      <h2 id="first-reading-title">קריאת מונה ראשונה</h2>
      <p className="screen-intro">הזינו את המרחק הכולל שמופיע באפליקציית הרכב.</p>
      <form className="form" onSubmit={handleSubmit}>
        <div className="card form-group">
          <label className="field">
            <span>קריאת מונה (ק״מ)</span>
            <input
              type="number"
              inputMode="numeric"
              required
              min={lease.startingReading}
              step={1}
              value={odometer}
              onChange={(e) => setOdometer(e.target.value)}
            />
          </label>
          <label className="field">
            <span>תאריך</span>
            <input
              type="date"
              required
              min={lease.leaseStart}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>
        <button type="submit" className="button-primary">
          שמירה
        </button>
      </form>
    </section>
  );
}
