import { describe, expect, it } from 'vitest';
import { createPointerTracker, deletedViaKeyboard, holdsOnFocus } from './deleteToastFocus';

describe('deletedViaKeyboard', () => {
  it('treats a click with no recorded pointer as a keyboard delete', () => {
    expect(deletedViaKeyboard(undefined)).toBe(true);
    expect(deletedViaKeyboard('')).toBe(true);
  });

  it('treats a mouse, touch or pen press as a pointer delete', () => {
    expect(deletedViaKeyboard('mouse')).toBe(false);
    expect(deletedViaKeyboard('touch')).toBe(false);
    expect(deletedViaKeyboard('pen')).toBe(false);
  });
});

describe('holdsOnFocus', () => {
  it('always holds for focus the person moved themselves', () => {
    expect(holdsOnFocus({ programmatic: false, viaKeyboard: true })).toBe(true);
    expect(holdsOnFocus({ programmatic: false, viaKeyboard: false })).toBe(true);
  });

  it('holds for the focus the app moves to Undo after a keyboard delete', () => {
    expect(holdsOnFocus({ programmatic: true, viaKeyboard: true })).toBe(true);
  });

  it('does not hold for the focus the app moves to Undo after a pointer delete', () => {
    expect(holdsOnFocus({ programmatic: true, viaKeyboard: false })).toBe(false);
  });
});

describe('createPointerTracker', () => {
  it('reads a click with no press before it as a keyboard delete', () => {
    expect(createPointerTracker().takeViaKeyboard()).toBe(true);
  });

  it('reads a press then click as a pointer delete, and forgets it after the click', () => {
    const tracker = createPointerTracker();
    tracker.down('mouse');
    expect(tracker.takeViaKeyboard()).toBe(false);
    expect(tracker.takeViaKeyboard()).toBe(true);
  });

  it('forgets a cancelled press', () => {
    const tracker = createPointerTracker();
    tracker.down('touch');
    tracker.cancel();
    expect(tracker.takeViaKeyboard()).toBe(true);
  });

  it('forgets a press dragged off the button while still down', () => {
    const tracker = createPointerTracker();
    tracker.down('mouse');
    tracker.leave(1);
    expect(tracker.takeViaKeyboard()).toBe(true);
  });

  it('ignores a right or middle press, which never clicks, so a later Enter reads as keyboard', () => {
    const tracker = createPointerTracker();
    tracker.down('mouse', 2);
    expect(tracker.takeViaKeyboard()).toBe(true);
    tracker.down('mouse', 1);
    expect(tracker.takeViaKeyboard()).toBe(true);
  });

  it('still reads a primary press (button 0, or none given for touch and pen) as a pointer delete', () => {
    const tracker = createPointerTracker();
    tracker.down('mouse', 0);
    expect(tracker.takeViaKeyboard()).toBe(false);
    tracker.down('pen');
    expect(tracker.takeViaKeyboard()).toBe(false);
  });

  it('keeps a touch whose pointer leaves after it was lifted, before the click', () => {
    const tracker = createPointerTracker();
    tracker.down('touch');
    tracker.leave(0);
    expect(tracker.takeViaKeyboard()).toBe(false);
  });
});
