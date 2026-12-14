/**
 * Deletes that are waiting out their Undo window, or sent but not yet confirmed (spec 019).
 * The request a page sends as it goes away can be lost under the offline helper, so the intent is
 * kept in localStorage and finished on the next start. Only the place's numeric ID and times are
 * stored: no name, coordinates or visitor key.
 *
 * Storage is passed in, so this stays pure (like `createVisitorKeyStore` in `visitorKey.ts`) and a
 * failing or missing storage never breaks the app: reads give [] and writes are swallowed.
 */
export const PENDING_DELETES_KEY = 'lepak-pending-deletes';

/** An owner whose heartbeat is older than this is treated as gone (research R3). */
export const OWNER_STALE_MS = 15_000;

/** Entries older than this are dropped unsent (the visitor retention of spec 013). */
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

export interface PendingStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface PendingEntry {
  id: number;
  createdAt: number;
  /** Last time the page that owns this entry was alive. */
  ownerSeenAt: number;
  /** Set by the owning page on `pagehide`, for its own entries only. */
  leftAt?: number;
}

function isEntryId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseEntries(raw: string | null, now: number): PendingEntry[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const byId = new Map<number, PendingEntry>();
  for (const item of parsed) {
    if (typeof item !== 'object' || item === null) continue;
    const { id, createdAt, ownerSeenAt, leftAt } = item as Record<string, unknown>;
    if (!isEntryId(id) || !isTime(createdAt)) continue;
    if (now - createdAt > MAX_AGE_MS) continue;
    const entry: PendingEntry = {
      id,
      createdAt,
      ownerSeenAt: isTime(ownerSeenAt) ? ownerSeenAt : createdAt,
    };
    if (isTime(leftAt)) entry.leftAt = leftAt;
    const existing = byId.get(id);
    if (!existing || entry.createdAt < existing.createdAt) byId.set(id, entry);
  }
  return [...byId.values()];
}

/** The valid stored entries. Never throws. */
export function readPending(storage: PendingStorage | undefined, now: number): PendingEntry[] {
  try {
    return parseEntries(storage?.getItem(PENDING_DELETES_KEY) ?? null, now);
  } catch {
    return [];
  }
}

function write(storage: PendingStorage | undefined, entries: PendingEntry[]): void {
  try {
    storage?.setItem(PENDING_DELETES_KEY, JSON.stringify(entries));
  } catch {
    // Quota or blocked storage: the keepalive request on exit is then the only safeguard.
  }
}

/** Records a delete, replacing any entry for the same id. */
export function addPending(storage: PendingStorage | undefined, id: number, now: number): void {
  const others = readPending(storage, now).filter((entry) => entry.id !== id);
  write(storage, [...others, { id, createdAt: now, ownerSeenAt: now }]);
}

/** Heartbeat: the owning page is still alive for these ids. */
export function touchPending(
  storage: PendingStorage | undefined,
  ids: readonly number[],
  now: number,
): void {
  if (ids.length === 0) return;
  const entries = readPending(storage, now);
  let changed = false;
  for (const entry of entries) {
    if (ids.includes(entry.id)) {
      entry.ownerSeenAt = now;
      changed = true;
    }
  }
  if (changed) write(storage, entries);
}

/** The owning page is going away: mark its own entries, and only those, as left. */
export function markLeft(
  storage: PendingStorage | undefined,
  ids: readonly number[],
  now: number,
): void {
  if (ids.length === 0) return;
  const entries = readPending(storage, now);
  let changed = false;
  for (const entry of entries) {
    if (ids.includes(entry.id)) {
      entry.leftAt = now;
      changed = true;
    }
  }
  if (changed) write(storage, entries);
}

/** Forgets the entry for this id (Undo, or the server confirmed the delete). */
export function removePending(storage: PendingStorage | undefined, id: number): void {
  const entries = readPending(storage, Date.now());
  const kept = entries.filter((entry) => entry.id !== id);
  if (kept.length !== entries.length) write(storage, kept);
}

/** Entries whose owning page is gone, so this page may finish the delete. */
export function replayable(entries: readonly PendingEntry[], now: number): PendingEntry[] {
  return entries.filter(
    (entry) => entry.leftAt !== undefined || now - entry.ownerSeenAt > OWNER_STALE_MS,
  );
}

/** `window.localStorage`, or undefined when the browser blocks it. */
export function browserPendingStorage(): PendingStorage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
