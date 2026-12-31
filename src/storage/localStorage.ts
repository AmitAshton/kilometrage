import { parse, serialize, type AppState } from './document';

const STORAGE_KEY = 'kilometrage';

/** Thin adapter over browser localStorage. Not unit-tested (see spec). */
export function loadState(storage: Storage = localStorage): AppState | undefined {
  const text = storage.getItem(STORAGE_KEY);
  if (text === null) return undefined;
  const result = parse(text);
  return result.ok ? result.state : undefined;
}

export function saveState(state: AppState, storage: Storage = localStorage): void {
  storage.setItem(STORAGE_KEY, serialize(state));
}
