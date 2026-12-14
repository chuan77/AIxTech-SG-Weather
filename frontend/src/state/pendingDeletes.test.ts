import { describe, expect, it } from 'vitest';
import {
  PENDING_DELETES_KEY,
  addPending,
  markLeft,
  readPending,
  removePending,
  replayable,
  touchPending,
  type PendingStorage,
} from './pendingDeletes';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;

function fakeStorage(initial?: string): PendingStorage & { raw: () => string | null } {
  let value: string | null = initial ?? null;
  return {
    getItem: () => value,
    setItem: (_key, next) => {
      value = next;
    },
    raw: () => value,
  };
}

function stored(storage: { raw: () => string | null }) {
  return JSON.parse(storage.raw() ?? '[]');
}

describe('readPending', () => {
  it('returns [] for a missing key', () => {
    expect(readPending(fakeStorage(), NOW)).toEqual([]);
  });

  it('returns [] for unparsable JSON or a non-array', () => {
    expect(readPending(fakeStorage('{nope'), NOW)).toEqual([]);
    expect(readPending(fakeStorage('{"id":1}'), NOW)).toEqual([]);
    expect(readPending(fakeStorage('"text"'), NOW)).toEqual([]);
  });

  it('returns [] when there is no storage or getItem throws', () => {
    expect(readPending(undefined, NOW)).toEqual([]);
    const throwing: PendingStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {},
    };
    expect(readPending(throwing, NOW)).toEqual([]);
  });

  it('drops entries whose id is not a positive safe integer', () => {
    const entries = [
      { id: 0, createdAt: NOW },
      { id: -3, createdAt: NOW },
      { id: 1.5, createdAt: NOW },
      { id: '7', createdAt: NOW },
      { id: Number.MAX_SAFE_INTEGER + 1, createdAt: NOW },
      { id: null, createdAt: NOW },
      { id: 9, createdAt: NOW },
    ];
    const read = readPending(fakeStorage(JSON.stringify(entries)), NOW);
    expect(read.map((e) => e.id)).toEqual([9]);
  });

  it('drops entries that are not objects or lack a numeric createdAt', () => {
    const entries = [
      null,
      4,
      'x',
      { id: 3 },
      { id: 4, createdAt: 'now' },
      { id: 5, createdAt: NOW },
    ];
    const read = readPending(fakeStorage(JSON.stringify(entries)), NOW);
    expect(read.map((e) => e.id)).toEqual([5]);
  });

  it('collapses duplicate ids, keeping the earliest createdAt', () => {
    const entries = [
      { id: 2, createdAt: NOW - 1000, ownerSeenAt: NOW - 1000 },
      { id: 2, createdAt: NOW - 5000, ownerSeenAt: NOW - 5000 },
      { id: 2, createdAt: NOW - 3000, ownerSeenAt: NOW - 3000 },
    ];
    const read = readPending(fakeStorage(JSON.stringify(entries)), NOW);
    expect(read).toHaveLength(1);
    expect(read[0].createdAt).toBe(NOW - 5000);
  });

  it('drops entries created more than 90 days before now', () => {
    const entries = [
      { id: 1, createdAt: NOW - 91 * DAY },
      { id: 2, createdAt: NOW - 89 * DAY },
    ];
    const read = readPending(fakeStorage(JSON.stringify(entries)), NOW);
    expect(read.map((e) => e.id)).toEqual([2]);
  });

  it('falls back to createdAt when ownerSeenAt is missing', () => {
    const read = readPending(fakeStorage(JSON.stringify([{ id: 1, createdAt: NOW - 500 }])), NOW);
    expect(read[0].ownerSeenAt).toBe(NOW - 500);
  });

  it('keeps leftAt when it is a number and ignores it otherwise', () => {
    const entries = [
      { id: 1, createdAt: NOW, ownerSeenAt: NOW, leftAt: NOW + 5 },
      { id: 2, createdAt: NOW, ownerSeenAt: NOW, leftAt: 'x' },
    ];
    const read = readPending(fakeStorage(JSON.stringify(entries)), NOW);
    expect(read.find((e) => e.id === 1)?.leftAt).toBe(NOW + 5);
    expect(read.find((e) => e.id === 2)?.leftAt).toBeUndefined();
  });
});

describe('addPending', () => {
  it('adds an entry with ownerSeenAt and createdAt equal to now and no leftAt', () => {
    const storage = fakeStorage();
    addPending(storage, 4, NOW);
    expect(stored(storage)).toEqual([{ id: 4, createdAt: NOW, ownerSeenAt: NOW }]);
  });

  it('replaces the entry for the same id and keeps the others', () => {
    const storage = fakeStorage();
    addPending(storage, 4, NOW - 9000);
    addPending(storage, 5, NOW - 8000);
    markLeft(storage, [4], NOW - 7000);
    addPending(storage, 4, NOW);
    const read = readPending(storage, NOW);
    expect(read).toHaveLength(2);
    expect(read.find((e) => e.id === 4)).toEqual({ id: 4, createdAt: NOW, ownerSeenAt: NOW });
    expect(read.find((e) => e.id === 5)?.createdAt).toBe(NOW - 8000);
  });

  it('writes under the documented key', () => {
    let key = '';
    addPending({ getItem: () => null, setItem: (k) => (key = k) }, 1, NOW);
    expect(key).toBe(PENDING_DELETES_KEY);
    expect(PENDING_DELETES_KEY).toBe('lepak-pending-deletes');
  });
});

describe('touchPending', () => {
  it('sets ownerSeenAt only on the listed ids that exist', () => {
    const storage = fakeStorage();
    addPending(storage, 1, NOW - 20_000);
    addPending(storage, 2, NOW - 20_000);
    touchPending(storage, [1, 99], NOW);
    const read = readPending(storage, NOW);
    expect(read.find((e) => e.id === 1)?.ownerSeenAt).toBe(NOW);
    expect(read.find((e) => e.id === 2)?.ownerSeenAt).toBe(NOW - 20_000);
    expect(read.find((e) => e.id === 99)).toBeUndefined();
  });
});

describe('markLeft', () => {
  it('sets leftAt only on the listed ids and leaves other tabs entries untouched', () => {
    const storage = fakeStorage();
    addPending(storage, 1, NOW - 1000);
    addPending(storage, 2, NOW - 1000);
    markLeft(storage, [1, 99], NOW);
    const read = readPending(storage, NOW);
    expect(read.find((e) => e.id === 1)?.leftAt).toBe(NOW);
    expect(read.find((e) => e.id === 2)?.leftAt).toBeUndefined();
    expect(read.find((e) => e.id === 99)).toBeUndefined();
  });
});

describe('removePending', () => {
  it('removes only that id', () => {
    const storage = fakeStorage();
    addPending(storage, 1, NOW);
    addPending(storage, 2, NOW);
    removePending(storage, 1);
    expect(readPending(storage, NOW).map((e) => e.id)).toEqual([2]);
  });

  it('does nothing for an id that is not stored', () => {
    const storage = fakeStorage();
    addPending(storage, 2, NOW);
    removePending(storage, 7);
    expect(readPending(storage, NOW).map((e) => e.id)).toEqual([2]);
  });
});

describe('replayable', () => {
  const entry = (overrides: object) => ({
    id: 1,
    createdAt: NOW - 60_000,
    ownerSeenAt: NOW,
    ...overrides,
  });

  it('includes an entry with leftAt', () => {
    expect(replayable([entry({ leftAt: NOW - 10 })], NOW)).toHaveLength(1);
  });

  it('includes an entry whose owner was last seen over 15 s ago', () => {
    expect(replayable([entry({ ownerSeenAt: NOW - 15_001 })], NOW)).toHaveLength(1);
  });

  it('excludes an entry exactly 15 s old with no leftAt', () => {
    expect(replayable([entry({ ownerSeenAt: NOW - 15_000 })], NOW)).toHaveLength(0);
  });

  it('excludes an entry with no leftAt and a fresh ownerSeenAt, even if createdAt is old', () => {
    expect(replayable([entry({ createdAt: NOW - 80 * DAY })], NOW)).toHaveLength(0);
  });
});

describe('storage failures', () => {
  it('every writer swallows a setItem that throws', () => {
    const full: PendingStorage = {
      getItem: () => JSON.stringify([{ id: 1, createdAt: NOW, ownerSeenAt: NOW }]),
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(() => addPending(full, 2, NOW)).not.toThrow();
    expect(() => touchPending(full, [1], NOW)).not.toThrow();
    expect(() => markLeft(full, [1], NOW)).not.toThrow();
    expect(() => removePending(full, 1)).not.toThrow();
  });

  it('every writer tolerates a missing storage', () => {
    expect(() => addPending(undefined, 2, NOW)).not.toThrow();
    expect(() => touchPending(undefined, [1], NOW)).not.toThrow();
    expect(() => markLeft(undefined, [1], NOW)).not.toThrow();
    expect(() => removePending(undefined, 1)).not.toThrow();
  });
});
