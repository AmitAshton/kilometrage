import { useState } from 'react';
import { findReadingConflicts, type ReadingConflict } from '../domain';
import { formatDate, formatKm } from '../format';
import type { AppState } from '../storage';
import { exportBackup } from './backupFile';
import { ImportBackupButton } from './ImportBackupButton';
import { LeaseForm } from './LeaseForm';

interface SettingsScreenProps {
  state: AppState;
  onChange: (state: AppState) => void;
  onBack: () => void;
}

type Notice = { kind: 'status' | 'alert'; message: string } | undefined;

const CONFLICT_MESSAGES: Record<ReadingConflict['kind'], string> = {
  'before-lease-start': 'לפני תחילת הליסינג',
  'below-starting-reading': 'נמוכה מקריאת המונה ההתחלתית',
};

export function SettingsScreen({ state, onChange, onBack }: SettingsScreenProps) {
  const [notice, setNotice] = useState<Notice>();
  // Bumped on import so the Lease form shows the restored values.
  const [formKey, setFormKey] = useState(0);
  const conflicts = findReadingConflicts(state.lease, state.readings);

  return (
    <section aria-labelledby="settings-title" className="screen">
      <div className="screen-toolbar">
        <button type="button" className="button-link" onClick={onBack}>
          חזרה
        </button>
      </div>
      <h2 id="settings-title">הגדרות</h2>

      <h3 className="section-title">פרטי הליסינג</h3>
      <LeaseForm
        key={formKey}
        initial={state.lease}
        submitLabel="שמירת פרטי הליסינג"
        onSubmit={(lease) => {
          onChange({ ...state, lease });
          setNotice({ kind: 'status', message: 'פרטי הליסינג נשמרו.' });
        }}
      />

      {conflicts.length > 0 && (
        <section className="card warning" aria-label="קריאות שאינן תואמות">
          <p>הקריאות הבאות אינן תואמות את פרטי הליסינג. הן נשמרו כפי שהן — כדאי לבדוק אותן:</p>
          <ul>
            {conflicts.map(({ reading, kind }) => (
              <li key={reading.date}>
                {formatDate(reading.date)}: {formatKm(reading.odometer)} ק״מ — {CONFLICT_MESSAGES[kind]}
              </li>
            ))}
          </ul>
        </section>
      )}

      <h3 className="section-title">גיבוי</h3>
      <div className="card backup">
        <p className="screen-intro">
          שמרו קובץ גיבוי ב״קבצים״ או ב־iCloud. ייבוא גיבוי מחליף את כל הנתונים הנוכחיים.
        </p>
        <button type="button" className="button-primary" onClick={() => void exportBackup(state)}>
          ייצוא גיבוי
        </button>
        <ImportBackupButton
          onImport={(restored) => {
            onChange(restored);
            setFormKey((k) => k + 1);
            setNotice({ kind: 'status', message: 'הנתונים שוחזרו מהגיבוי.' });
          }}
          onError={(message) => setNotice({ kind: 'alert', message })}
        />
      </div>

      {notice && (
        <p role={notice.kind} className={notice.kind === 'alert' ? 'notice notice-error' : 'notice'}>
          {notice.message}
        </p>
      )}
    </section>
  );
}
