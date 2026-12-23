import { afterEach, beforeEach, expect, it, vi } from "vitest";

const page = Object.assign(new EventTarget(), { visibilityState: "visible" });
const setVisible = (state: "visible" | "hidden") => {
  page.visibilityState = state;
  page.dispatchEvent(new Event("visibilitychange"));
};

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.stubGlobal("document", page);
  page.visibilityState = "visible";
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("starts hidden every time the app opens", async () => {
  const first = await import("@/lib/private-amounts");
  expect(first.areAmountsHidden()).toBe(true);
  first.setAmountsHidden(false);
  expect(first.areAmountsHidden()).toBe(false);
  vi.resetModules();
  expect((await import("@/lib/private-amounts")).areAmountsHidden()).toBe(true);
});

it("hides again after five minutes away, not after a quick look elsewhere", async () => {
  const amounts = await import("@/lib/private-amounts");
  const changed = vi.fn();
  const stop = amounts.onAmountsHiddenChange(changed);
  amounts.setAmountsHidden(false);

  setVisible("hidden");
  vi.advanceTimersByTime(4 * 60 * 1000);
  setVisible("visible");
  expect(amounts.areAmountsHidden()).toBe(false);

  setVisible("hidden");
  vi.advanceTimersByTime(5 * 60 * 1000);
  setVisible("visible");
  expect(amounts.areAmountsHidden()).toBe(true);
  expect(changed).toHaveBeenCalledTimes(2);
  stop();
});
