import { expect, it } from "vitest";
import { DEFAULT_PAYMENT_METHODS } from "@/lib/defaults";
import { addPaymentMethod, isPaymentNameTaken, renamePaymentMethod } from "@/lib/payment-methods";

it("gives every new method its own id", () => {
  const two = addPaymentMethod(addPaymentMethod(DEFAULT_PAYMENT_METHODS, "Sodexo"), "Paytm");
  expect(two.slice(-2)).toEqual([
    { id: "custom-1", name: "Sodexo" },
    { id: "custom-2", name: "Paytm" },
  ]);
});

it("keeps the id when renaming, so old entries follow", () => {
  const renamed = renamePaymentMethod(DEFAULT_PAYMENT_METHODS, "credit-card", "HDFC card");
  expect(renamed.find((m) => m.id === "credit-card")?.name).toBe("HDFC card");
  expect(renamed).toHaveLength(DEFAULT_PAYMENT_METHODS.length);
});

it("finds a name that's already used", () => {
  expect(isPaymentNameTaken(DEFAULT_PAYMENT_METHODS, "upi")).toBe(true);
  expect(isPaymentNameTaken(DEFAULT_PAYMENT_METHODS, "upi", "upi")).toBe(false);
});
