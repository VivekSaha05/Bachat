/**
 * Whether amounts are hidden, for when someone else can see the screen. They always start hidden:
 * nothing is stored, so opening or reloading the app hides them, and so does coming back after a while.
 */
let hidden = true;
const listeners = new Set<() => void>();

/** Long enough to check something in a payment app and come back. */
const AWAY_LIMIT_MS = 5 * 60 * 1000;
let leftAt: number | null = null;

export const areAmountsHidden = () => hidden;

export function setAmountsHidden(next: boolean): void {
  hidden = next;
  listeners.forEach((listener) => listener());
}

/** Phones keep an app open for days, so leaving it counts as closing it after a few minutes. */
function onVisibilityChange() {
  if (document.visibilityState === "hidden") {
    leftAt = Date.now();
    return;
  }
  if (leftAt !== null && Date.now() - leftAt >= AWAY_LIMIT_MS) setAmountsHidden(true);
  leftAt = null;
}

export function onAmountsHiddenChange(listener: () => void): () => void {
  if (listeners.size === 0) document.addEventListener("visibilitychange", onVisibilityChange);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}
