import { useState, type FormEvent } from 'react';
import { today } from '../clock';
import type { OdometerReading, ReadingLogError } from '../domain';
import { readingLogErrorMessage } from './readingLogErrorMessage';

interface ReadingFormProps {
  /** Values to edit; a new reading defaults to today's date. */
  initial?: OdometerReading;
  submitLabel: string;
  /** Returns a typed error to show, or undefined when the reading was saved. */
  onSubmit: (reading: OdometerReading) => ReadingLogError | undefined;
  onCancel?: () => void;
}

export function ReadingForm({ initial, submitLabel, onSubmit, onCancel }: ReadingFormProps) {
  const [date, setDate] = useState(initial?.date ?? today());
  const [odometer, setOdometer] = useState(initial ? String(initial.odometer) : '');
  const [error, setError] = useState<string>();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const rejection = onSubmit({ date, odometer: Number(odometer) });
    if (rejection) {
      setError(readingLogErrorMessage(rejection));
    } else {
      setError(undefined);
      if (!initial) setOdometer('');
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="card form-group">
        <label className="field">
          <span>קריאת מונה (ק״מ)</span>
          <input
            type="number"
            inputMode="numeric"
            required
            step={1}
            value={odometer}
            onChange={(e) => setOdometer(e.target.value)}
          />
        </label>
        <label className="field">
          <span>תאריך</span>
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="submit" className="button-primary">
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="button-secondary" onClick={onCancel}>
            ביטול
          </button>
        )}
      </div>
    </form>
  );
}
