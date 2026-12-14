/**
 * When the Undo offer's countdown pauses for focus (spec 019, FR-003).
 *
 * The toast moves focus to Undo after every delete, so a keyboard or screen-reader user isn't
 * dropped on <body>. For a keyboard delete that focus pauses the countdown, as it always did
 * (WCAG 2.2.1). For a mouse, touch or pen delete the app's own move of focus must not: nobody is
 * reading the toast, so the countdown would never end. Focus the person moves themselves (Tab back
 * to Undo) and hover still pause it.
 */

/** `pointerType` is what the delete button's `pointerdown` recorded for this click, if anything. */
export function deletedViaKeyboard(pointerType: string | undefined): boolean {
  return pointerType !== 'mouse' && pointerType !== 'touch' && pointerType !== 'pen';
}

export function holdsOnFocus({
  programmatic,
  viaKeyboard,
}: {
  /** The app itself moved focus here (to Undo), rather than the person. */
  programmatic: boolean;
  viaKeyboard: boolean;
}): boolean {
  return !programmatic || viaKeyboard;
}

/**
 * Remembers how the press on a delete button started, between `pointerdown` and `click`.
 *
 * It is forgotten when a press is cancelled or dragged off the button (that press never clicks), so
 * a later Enter isn't mistaken for a pointer delete. A touch is different: the browser reports the
 * pointer leaving right after `pointerup` and before `click`, so a leave only counts while a button
 * or finger is still down (`buttons !== 0`).
 */
export function createPointerTracker() {
  let pointerType: string | undefined;
  return {
    down(type: string) {
      pointerType = type;
    },
    cancel() {
      pointerType = undefined;
    },
    leave(buttons: number) {
      if (buttons !== 0) pointerType = undefined;
    },
    /** Reads how this click started, and forgets it. */
    takeViaKeyboard(): boolean {
      const viaKeyboard = deletedViaKeyboard(pointerType);
      pointerType = undefined;
      return viaKeyboard;
    },
  };
}
