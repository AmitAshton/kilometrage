import { useEffect, useRef } from 'react';
import type { OdometerReading, ReadingLogError } from '../domain';
import { Icon } from './Icon';
import { ReadingForm } from './ReadingForm';

interface QuickAddSheetProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (reading: OdometerReading) => ReadingLogError | undefined;
}

/**
 * Bottom sheet for adding an Odometer Reading from the Dashboard. A native modal
 * <dialog> traps focus, closes on Escape and returns focus to the opener.
 */
export function QuickAddSheet({ open, onClose, onSubmit }: QuickAddSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialog.querySelector<HTMLInputElement>('input[type="number"]')?.focus();
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby="quick-add-title"
      onClose={onClose}
      onClick={(e) => {
        // A tap on the backdrop (the dialog element itself, outside the panel) closes it.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel">
        <span className="sheet-grabber" aria-hidden="true" />
        <div className="sheet-header">
          <h2 id="quick-add-title">קריאה חדשה</h2>
          <button type="button" className="icon-button" aria-label="סגירה" onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <p className="screen-intro">המרחק הכולל מאפליקציית הרכב.</p>
        {open && (
          <ReadingForm
            submitLabel="שמירה"
            onSubmit={(reading) => {
              const error = onSubmit(reading);
              if (!error) onClose();
              return error;
            }}
          />
        )}
      </div>
    </dialog>
  );
}
