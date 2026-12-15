/**
 * Whether a lazily loaded part of the page that failed should say "reload the page" rather than
 * "try again" (see ChunkBoundary). With no signal, Try again works once the signal is back. After a
 * deploy it never does: the page asks for the old build's chunk name again and gets the same 404.
 * So a retry that failed while the browser is online points to a stale page, and only a reload
 * fetches the new build.
 */
export function needsReload(failedRetries: number, online: boolean): boolean {
  return failedRetries >= 1 && online;
}
