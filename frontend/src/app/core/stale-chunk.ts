import { NavigationError } from '@angular/router';

const KEY = 'fk_stale_reload';
const STALE = /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i;

export function reloadOnStaleChunk(error: NavigationError): void {
  if (typeof window === 'undefined' || !STALE.test(String(error.error?.message ?? error.error))) {
    return;
  }
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < 10_000) {
      return;
    }
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return;
  }
  window.location.assign(error.url);
}
