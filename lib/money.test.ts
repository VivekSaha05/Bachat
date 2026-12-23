import { describe, expect, it } from "vitest";
import {
  formatINR,
  formatINRCompact,
  formatINREntry,
  formatINRExact,
  formatPercent,
  groupTyped,
  groupWhileTyping,
  paiseToInput,
  paiseToPlain,
  parseAmountToPaise,
  rupeesToPaise,
  sumPaise,
  HIDDEN_AMOUNT,
  maskAmounts,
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
    expect(norm(formatINRCompact(1_35_000_00))).toBe("₹1.35L");
    expect(norm(formatINRCompact(2_00_00_000_00))).toBe("₹2Cr");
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
    expect(paiseToInput(1_00_000_00)).toBe("1,00,000");
    expect(paiseToInput(null)).toBe("");
  });

  it("paiseToPlain has no commas, for files", () => {
    expect(paiseToPlain(12_34_567_50)).toBe("1234567.50");
    expect(paiseToPlain(null)).toBe("");
  });

  it("sumPaise adds integers", () => {
    expect(sumPaise([10, 20, 30])).toBe(60);
    expect(sumPaise([])).toBe(0);
  });
});

describe("formatINREntry", () => {
  it("shows paise only when there are some", () => {
    expect(formatINREntry(1_500_00)).toBe("₹1,500");
    expect(formatINREntry(150_50)).toBe("₹150.50");
  });
});

describe("maskAmounts", () => {
  it("hides every amount and nothing else", () => {
    expect(maskAmounts("Put away ₹5,000 more this month")).toBe(
      `Put away ${HIDDEN_AMOUNT} more this month`,
    );
    expect(maskAmounts("SIP ₹1,00,000, Emergency fund ₹149.50. 2 days left")).toBe(
      `SIP ${HIDDEN_AMOUNT}, Emergency fund ${HIDDEN_AMOUNT}. 2 days left`,
    );
    expect(maskAmounts("Rent and EMIs take 45% of your income")).toBe(
      "Rent and EMIs take 45% of your income",
    );
  });
  it("covers what the formatters write", () => {
    for (const paise of [0, 5, 15050, -250000, 1234567890]) {
      expect(maskAmounts(formatINR(paise))).toBe(HIDDEN_AMOUNT);
      expect(maskAmounts(formatINRExact(paise))).toBe(HIDDEN_AMOUNT);
    }
  });
});

describe("commas while typing", () => {
  it.each([
    ["", ""],
    ["1", "1"],
    ["999", "999"],
    ["1000", "1,000"],
    ["50000", "50,000"],
    ["100000", "1,00,000"],
    ["1000000", "10,00,000"],
    ["10000000", "1,00,00,000"],
    ["1,0000", "10,000"],
    ["150000.5", "1,50,000.5"],
    ["1500.", "1,500."],
    ["₹150000", "₹1,50,000"],
  ])("%s → %s", (text, expected) => {
    expect(groupTyped(text)).toBe(expected);
  });

  it("leaves what isn't a number alone", () => {
    for (const text of ["abc", "12a", "1.2.3", "-500", "."]) expect(groupTyped(text)).toBe(text);
  });

  /** Types or deletes at the "|" and shows where the cursor ends up. */
  const at = (marked: string, deleted: "before" | "after" | null = null) => {
    const cursor = marked.indexOf("|");
    const next = groupWhileTyping(marked.replace("|", ""), cursor, deleted);
    return `${next.text.slice(0, next.cursor)}|${next.text.slice(next.cursor)}`;
  };

  it("keeps the cursor next to the same digit", () => {
    expect(at("1000|")).toBe("1,000|");
    expect(at("50,0000|")).toBe("5,00,000|");
    expect(at("19|,000")).toBe("19|,000");
    expect(at("129|,000")).toBe("1,29|,000");
    expect(at("|5,000")).toBe("|5,000");
  });

  it("deletes digits as usual, and the digit next to a deleted comma", () => {
    expect(at("1,00,00|", "before")).toBe("10,000|");
    expect(at("|00,000", "before")).toBe("|00,000");
    expect(at("1|000", "before")).toBe("|000");
    expect(at("12|34,567", "before")).toBe("1|,34,567");
    expect(at("12|34,567", "after")).toBe("1,2|4,567");
  });
});
