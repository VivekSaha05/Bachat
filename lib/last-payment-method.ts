/** Remembers, on this device, how the person last paid. */
const key = (uid: string) => `bachat:last-payment-method:${uid}`;

export function readLastPaymentMethod(uid: string): string | null {
  try {
    return localStorage.getItem(key(uid));
  } catch {
    return null; // Storage is blocked (private mode); the first method is a fine default.
  }
}

export function saveLastPaymentMethod(uid: string, id: string): void {
  try {
    localStorage.setItem(key(uid), id);
  } catch {
    // Nothing to do: it's only a convenience.
  }
}
