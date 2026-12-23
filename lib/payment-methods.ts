import type { PaymentMethod } from "@/lib/defaults";

/** firestore.rules has the same limit. */
export const MAX_PAYMENT_METHODS = 20;

/** Entries keep a method's id, so an id never changes and is never used again for another one. */
function nextId(methods: readonly PaymentMethod[]): string {
  const taken = new Set(methods.map((m) => m.id));
  let number = 1;
  while (taken.has(`custom-${number}`)) number++;
  return `custom-${number}`;
}

export const addPaymentMethod = (
  methods: readonly PaymentMethod[],
  name: string,
): PaymentMethod[] => [...methods, { id: nextId(methods), name }];

export const renamePaymentMethod = (
  methods: readonly PaymentMethod[],
  id: string,
  name: string,
): PaymentMethod[] => methods.map((m) => (m.id === id ? { ...m, name } : m));

export const isPaymentNameTaken = (
  methods: readonly PaymentMethod[],
  name: string,
  exceptId?: string,
) => methods.some((m) => m.id !== exceptId && m.name.toLowerCase() === name.toLowerCase());
