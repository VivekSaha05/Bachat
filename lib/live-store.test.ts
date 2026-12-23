import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { closeAllLists, readList, subscribeToList, type Connect } from "@/lib/live-store";

/** A pretend connection that the test sends to. */
function source() {
  const disconnect = vi.fn();
  let sendItems: (items: string[]) => void = () => {};
  let sendError: (error: Error) => void = () => {};
  const connect = vi.fn<Connect<string>>((onItems, onError) => {
    sendItems = onItems;
    sendError = onError;
    return disconnect;
  });
  return {
    connect,
    disconnect,
    send: (...items: string[]) => sendItems(items),
    fail: () => sendError(new Error("no")),
  };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  closeAllLists();
  vi.useRealTimers();
});

describe("live lists", () => {
  it("shares one connection and tells everyone", () => {
    const list = source();
    const [a, b] = [vi.fn(), vi.fn()];
    subscribeToList("k", list.connect, a);
    subscribeToList("k", list.connect, b);
    expect(readList("k")).toEqual({ items: [], loading: true, error: null });

    list.send("x");
    expect(list.connect).toHaveBeenCalledTimes(1);
    expect([a, b].map((f) => f.mock.calls.length)).toEqual([1, 1]);
    expect(readList("k")).toEqual({ items: ["x"], loading: false, error: null });
    // React needs the same object until something changes.
    expect(readList("k")).toBe(readList("k"));
  });

  it("keeps separate lists apart", () => {
    const [one, two] = [source(), source()];
    subscribeToList("2026-11", one.connect, vi.fn());
    subscribeToList("2026-12", two.connect, vi.fn());
    one.send("november");
    expect(readList("2026-12").loading).toBe(true);
  });

  it("stays warm for a minute, then disconnects", () => {
    const list = source();
    const leave = subscribeToList("k", list.connect, vi.fn());
    list.send("x");
    leave();
    vi.advanceTimersByTime(59_000);
    const leaveAgain = subscribeToList("k", list.connect, vi.fn());
    expect(readList("k").items).toEqual(["x"]);
    vi.advanceTimersByTime(120_000);
    expect(list.disconnect).not.toHaveBeenCalled();

    leaveAgain();
    vi.advanceTimersByTime(60_000);
    expect(list.connect).toHaveBeenCalledTimes(1);
    expect(list.disconnect).toHaveBeenCalledTimes(1);
    expect(readList("k").loading).toBe(true);
  });

  it("keeps what it had when it fails, and tries again on the next visit", () => {
    const list = source();
    const leave = subscribeToList("k", list.connect, vi.fn());
    list.send("x");
    list.fail();
    expect(readList("k")).toMatchObject({ items: ["x"], loading: false, error: new Error("no") });
    leave();
    subscribeToList("k", list.connect, vi.fn());
    expect(list.connect).toHaveBeenCalledTimes(2);
    expect(readList("k").loading).toBe(true);
  });

  it("forgets everything when someone signs out", () => {
    const list = source();
    const leave = subscribeToList("k", list.connect, vi.fn());
    list.send("private");
    closeAllLists();
    expect(list.disconnect).toHaveBeenCalledTimes(1);
    expect(readList("k").items).toEqual([]);

    // A late goodbye from the old page must not touch the next person's list.
    const next = source();
    subscribeToList("k", next.connect, vi.fn());
    leave();
    vi.advanceTimersByTime(120_000);
    expect(next.disconnect).not.toHaveBeenCalled();
  });
});
