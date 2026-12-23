/**
 * Puts the keyboard back where it was when a drawer or dialog closes. Most of ours are opened from
 * state (a menu, the N key), so there is no trigger for the dialog itself to go back to.
 */
const REMEMBERED = 10;
/** These are gone by the time the dialog closes. */
const PASSING = "[role=menu], [role=listbox]";

const recent: HTMLElement[] = [];
let usedKeyboard = false;

if (typeof document !== "undefined") {
  document.addEventListener("focusin", ({ target }) => {
    if (!(target instanceof HTMLElement) || target.closest(PASSING)) return;
    if (recent.at(-1) === target) return;
    recent.push(target);
    if (recent.length > REMEMBERED) recent.shift();
  });
  document.addEventListener("keydown", () => (usedKeyboard = true), true);
  document.addEventListener("pointerdown", () => (usedKeyboard = false), true);
}

/** For `onCloseAutoFocus` of a dialog: go to the last thing used outside it that is still there. */
export function returnFocus(event: Event): void {
  event.preventDefault();
  const closing = event.target;
  recent
    .findLast((el) => el.isConnected && !(closing instanceof Node && closing.contains(el)))
    // A focus ring helps with a keyboard, and is only noise after a tap.
    ?.focus({ preventScroll: true, focusVisible: usedKeyboard });
}
