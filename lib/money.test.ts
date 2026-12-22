import { describe, expect, it } from "vitest";
import {
  formatINR,
  formatINRCompact,
  formatINREntry,
  formatINRExact,
  formatINRSigned,
  formatPercent,
  isPaise,
  paiseToInput,
  parseAmountToPaise,
  rupeesToPaise,
  sumPaise,
} from "./money";

// Intl uses a narrow no-break space in some locales; normalise for readable assertions.
const norm = (s: string) => s.replace(/[  ]/g, " ");

describe("formatINR", () => {
  it("uses Indian digit grouping and the rupee sign", () => {
    expect(formatINR(1_00_000_00)).toBe("₹1,00,000");
    expect(formatINR(12_34_567_00)).toBe("₹12,34,567");
    expect(formatINR(0)).toBe("₹0");
  });

  it("shows whole rupees only, rounding half up", () => {
    expect(formatINR(15050)).toBe("₹151");
    expect(formatINR(15049)).toBe("₹150");
  });

  it("formats negatives with a leading minus", () => {
    expect(formatINR(-30000)).toBe("-₹300");
  });
});

describe("other formatters", () => {
  it("formatINRExact keeps paise", () => {
    expect(formatINRExact(15050)).toBe("₹150.50");
    expect(formatINRExact(1_00_000_00)).toBe("₹1,00,000.00");
  });

  it("formatINRCompact uses lakh/crore style", () => {
    expect(norm(formatINRCompact(1_50_000_00))).toBe("₹1.5L");
    expect(norm(formatINRCompact(2_00_00_000_00))).toBe("₹2Cr");
  });

  it("formatINRSigned shows direction", () => {
    expect(formatINRSigned(50000)).toBe("+₹500");
    expect(formatINRSigned(-50000)).toBe("−₹500");
    expect(formatINRSigned(0)).toBe("₹0");
  });

  it("formatPercent rounds and handles missing values", () => {
    expect(formatPercent(0.6234)).toBe("62%");
    expect(formatPercent(1.2)).toBe("120%");
    expect(formatPercent(null)).toBe("—");
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe("—");
  });
});

describe("parseAmountToPaise", () => {
  it.each([
    ["150", 15000],
    ["150.5", 15050],
    ["150.50", 15050],
    ["0.29", 29],
    ["0.07", 7],
    [".5", 50],
    ["1.", 100],
    ["1,00,000", 1_00_000_00],
    ["₹ 2,499.99", 249999],
    ["Rs. 500", 50000],
    ["  42  ", 4200],
    ["0", 0],
  ])("parses %j → %i paise", (input, expected) => {
    expect(parseAmountToPaise(input)).toBe(expected);
  });

  it.each(["", ".", "abc", "1.234", "-5", "1e3", "12..5", "1.2.3"])("rejects %j", (input) => {
    expect(parseAmountToPaise(input)).toBeNull();
  });

  it("never introduces float error", () => {
    for (let r = 0; r < 1000; r++) {
      for (const p of [1, 7, 29, 57, 99]) {
        const text = `${r}.${String(p).padStart(2, "0")}`;
        expect(parseAmountToPaise(text)).toBe(r * 100 + p);
      }
    }
  });
});

describe("conversions", () => {
  it("rupeesToPaise rounds float input correctly", () => {
    expect(rupeesToPaise(1.005)).toBe(101);
    expect(rupeesToPaise(150.5)).toBe(15050);
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
    expect(rupeesToPaise(-12.34)).toBe(-1234);
    expect(rupeesToPaise(2.675)).toBe(268);
    expect(rupeesToPaise(1e-7)).toBe(0);
    expect(rupeesToPaise(1e21)).toBe(1e23);
  });

  it("rupeesToPaise rejects non-finite numbers", () => {
    expect(() => rupeesToPaise(Number.NaN)).toThrow(RangeError);
  });

  it("paiseToInput round-trips through parseAmountToPaise", () => {
    for (const paise of [0, 5, 50, 100, 15050, 99999, 1_00_000_00]) {
      expect(parseAmountToPaise(paiseToInput(paise))).toBe(paise);
    }
    expect(paiseToInput(15050)).toBe("150.50");
    expect(paiseToInput(15000)).toBe("150");
    expect(paiseToInput(null)).toBe("");
  });

  it("sumPaise adds integers", () => {
    expect(sumPaise([10, 20, 30])).toBe(60);
    expect(sumPaise([])).toBe(0);
  });

  it("isPaise accepts only safe integers", () => {
    expect(isPaise(100)).toBe(true);
    expect(isPaise(1.5)).toBe(false);
    expect(isPaise("100")).toBe(false);
  });
});

describe("formatINREntry", () => {
  it("shows paise only when there are some", () => {
    expect(formatINREntry(1_500_00)).toBe("₹1,500");
    expect(formatINREntry(150_50)).toBe("₹150.50");
  });
});
