import { describe, expect, it } from "vitest";
import { keyboardFit, scrollToShow } from "./keyboard-fit";

describe("keyboardFit", () => {
  const visible = { height: 504, offsetTop: 0, scale: 1 };

  it("is the part of the page behind the keyboard", () => {
    expect(keyboardFit(874, visible)).toEqual({ covered: 370, shifted: 0 });
  });

  it("counts the keyboard once when the phone has moved the page up for it", () => {
    expect(keyboardFit(874, { ...visible, offsetTop: 100 })).toEqual({
      covered: 270,
      shifted: 100,
    });
    expect(keyboardFit(874, { ...visible, offsetTop: 370 })).toEqual({ covered: 0, shifted: 370 });
  });

  it("never moves further than the keyboard is tall", () => {
    expect(keyboardFit(874, { ...visible, offsetTop: 500 })).toEqual({ covered: 0, shifted: 370 });
    expect(keyboardFit(874, { ...visible, offsetTop: -20 })).toEqual({ covered: 370, shifted: 0 });
  });

  it("ignores browser bars, a leftover shift and pinch zoom", () => {
    expect(keyboardFit(874, { ...visible, height: 790 })).toBeNull();
    expect(keyboardFit(874, { ...visible, height: 874, offsetTop: 24 })).toBeNull();
    expect(keyboardFit(874, { ...visible, height: 437, scale: 2 })).toBeNull();
  });
});

describe("scrollToShow", () => {
  const area = { top: 100, bottom: 400 };

  it("leaves a field that can be seen alone", () => {
    expect(scrollToShow(area, { top: 200, bottom: 244 })).toBe(0);
  });

  it("scrolls down to a field below, and up to one above", () => {
    expect(scrollToShow(area, { top: 500, bottom: 544 })).toBe(180);
    expect(scrollToShow(area, { top: 60, bottom: 104 })).toBe(-76);
  });

  it("shows the top of a field that is taller than the space", () => {
    expect(scrollToShow(area, { top: 300, bottom: 900 })).toBe(164);
  });
});
