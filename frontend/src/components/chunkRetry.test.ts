import { describe, expect, it } from 'vitest';
import { needsReload } from './chunkRetry';

// When a lazily loaded part of the page fails (see ChunkBoundary), Try again helps with no signal
// but never after a deploy removed the old chunk: the same old file name is requested again. So a
// retry that fails while the browser is online is a reason to reload the page, not to retry.
describe('needsReload', () => {
  it('keeps offering Try again on the first failure', () => {
    expect(needsReload(0, true)).toBe(false);
    expect(needsReload(0, false)).toBe(false);
  });

  it('asks for a reload when a retry failed and the browser is online', () => {
    expect(needsReload(1, true)).toBe(true);
    expect(needsReload(3, true)).toBe(true);
  });

  it('keeps blaming the connection while the browser is offline, however many retries', () => {
    expect(needsReload(1, false)).toBe(false);
    expect(needsReload(5, false)).toBe(false);
  });
});
