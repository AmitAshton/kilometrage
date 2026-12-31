import { useState } from 'react';
import type { CalendarDate, OdometerReading, ReadingLogError } from '../domain';
import { formatDate, formatKm } from '../format';
import { ReadingForm } from './ReadingForm';

interface ReadingsLogScreenProps {
  readings: OdometerReading[];
  onAdd: (reading: OdometerReading) => ReadingLogError | undefined;
  onEdit: (originalDate: CalendarDate, reading: OdometerReading) => ReadingLogError | undefined;
  onDelete: (date: CalendarDate) => void;
}

export function ReadingsLogScreen({ readings, onAdd, onEdit, onDelete }: ReadingsLogScreenProps) {
  const [editing, setEditing] = useState<CalendarDate>();
  // The log is stored oldest-first; show the newest reading on top.
  const newestFirst = [...readings].reverse();

  return (
    <section aria-labelledby="readings-log-title" className="screen">
      <h2 id="readings-log-title">יומן קריאות</h2>
      <p className="screen-intro">הוספת קריאה חדשה מהמרחק הכולל באפליקציית הרכב.</p>
      <ReadingForm submitLabel="הוספת קריאה" onSubmit={onAdd} />

      <ul className="card reading-list" aria-label="קריאות מונה">
        {newestFirst.map((reading) =>
          editing === reading.date ? (
            <li key={reading.date} className="reading-row reading-row-editing">
              <ReadingForm
                initial={reading}
                submitLabel="שמירת שינויים"
                onSubmit={(next) => {
                  const error = onEdit(reading.date, next);
                  if (!error) setEditing(undefined);
                  return error;
                }}
                onCancel={() => setEditing(undefined)}
              />
            </li>
          ) : (
            <li key={reading.date} className="reading-row">
              <div className="reading-text">
                <span className="reading-odometer">{formatKm(reading.odometer)} ק״מ</span>
                <span className="reading-date">{formatDate(reading.date)}</span>
              </div>
              <div className="reading-actions">
                <button
                  type="button"
                  className="button-link"
                  aria-label={`עריכת הקריאה מ־${formatDate(reading.date)}`}
                  onClick={() => setEditing(reading.date)}
                >
                  עריכה
                </button>
                <button
                  type="button"
                  className="button-link button-destructive"
                  aria-label={`מחיקת הקריאה מ־${formatDate(reading.date)}`}
                  onClick={() => {
                    if (window.confirm(`למחוק את הקריאה מ־${formatDate(reading.date)}?`)) onDelete(reading.date);
                  }}
                >
                  מחיקה
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
