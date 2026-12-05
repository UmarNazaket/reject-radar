import type { NavigationError } from '@angular/router';

const RELOADED_KEY = 'rr_chunk_reload';

/**
 * A tab opened before a deploy still asks for the old build's chunks, which Pages no longer has: load the address afresh
 * instead, once per address, so a chunk that is really missing cannot reload forever.
 */
export function reloadOnStaleChunk(error: NavigationError, assign = (url: string) => location.assign(url)): void {
  const message = String((error.error as Error | undefined)?.message ?? error.error);
  if (!/dynamically imported module|Importing a module script failed/i.test(message)) return;
  try {
    if (sessionStorage.getItem(RELOADED_KEY) === error.url) return;
    sessionStorage.setItem(RELOADED_KEY, error.url);
  } catch {
    return;
  }
  assign(error.url);
}
