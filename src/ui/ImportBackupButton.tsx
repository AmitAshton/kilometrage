import { useId, type ChangeEvent } from 'react';
import { readBackup, type AppState } from '../storage';
import { backupErrorMessage } from './backupErrorMessage';
import { Icon } from './Icon';

interface ImportBackupButtonProps {
  onImport: (state: AppState) => void;
  onError: (message: string) => void;
}

/** File picker for an exported backup; calls `onImport` only after a successful read. */
export function ImportBackupButton({ onImport, onError }: ImportBackupButtonProps) {
  const id = useId();

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const result = readBackup(await file.text());
    input.value = ''; // allow picking the same file again
    if (result.ok) onImport(result.state);
    else onError(backupErrorMessage(result.error));
  }

  return (
    <>
      <label htmlFor={id} className="button-secondary">
        <Icon name="upload" size={18} /> ייבוא מגיבוי
      </label>
      <input
        id={id}
        className="visually-hidden"
        type="file"
        accept="application/json,.json"
        onChange={handleChange}
      />
    </>
  );
}
