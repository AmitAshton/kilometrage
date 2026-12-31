import { backupFileName, serialize, type AppState } from '../storage';
import { today } from '../clock';

/**
 * Hands the versioned backup document to the user: the iOS share sheet
 * ("Save to Files" / iCloud) when the browser can share files, otherwise a
 * plain download. Browser I/O only — not unit-tested (see spec).
 */
export async function exportBackup(state: AppState): Promise<void> {
  const name = backupFileName(today());
  const file = new File([serialize(state)], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      // The user closed the share sheet.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      throw error;
    }
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
