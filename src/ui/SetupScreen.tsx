import { useState } from 'react';
import type { Lease } from '../domain';
import type { AppState } from '../storage';
import { ImportBackupButton } from './ImportBackupButton';
import { LeaseForm } from './LeaseForm';

interface SetupScreenProps {
  onSubmit: (lease: Lease) => void;
  /** Restores a full backup instead of entering a new Lease (e.g. on a new phone). */
  onRestore: (state: AppState) => void;
}

export function SetupScreen({ onSubmit, onRestore }: SetupScreenProps) {
  const [importError, setImportError] = useState<string>();
  return (
    <section aria-labelledby="setup-title" className="screen">
      <h2 id="setup-title">הגדרת הליסינג</h2>
      <p className="screen-intro">הזינו את פרטי חוזה הליסינג. אפשר לשנות אותם בהמשך.</p>
      <LeaseForm submitLabel="המשך" onSubmit={onSubmit} />
      <div className="restore">
        <p className="screen-intro">יש לכם קובץ גיבוי?</p>
        <ImportBackupButton onImport={onRestore} onError={setImportError} />
        {importError && (
          <p role="alert" className="notice notice-error">
            {importError}
          </p>
        )}
      </div>
    </section>
  );
}
