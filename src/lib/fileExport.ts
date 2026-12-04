// Saving a backup file. In the browser this downloads the file; in the Android app
// (Capacitor) a native implementation is registered at start-up that writes the file
// and opens the system share sheet, so it can be saved to Drive, Files, e-mail, etc.
export type SaveFile = (name: string, text: string) => Promise<'saved' | 'shared'>;

async function browserSave(name: string, text: string): Promise<'saved'> {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'saved';
}

let impl: SaveFile = browserSave;

export function registerFileSaver(fn: SaveFile): void {
  impl = fn;
}

export function saveTextFile(name: string, text: string): Promise<'saved' | 'shared'> {
  return impl(name, text);
}

const LAST_KEY = 'fc-last-backup';
export function markBackupDone(now = Date.now()): void {
  try {
    localStorage.setItem(LAST_KEY, String(now));
  } catch {
    /* informational only */
  }
}
export function lastBackupAt(): number | null {
  try {
    const v = Number(localStorage.getItem(LAST_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}
