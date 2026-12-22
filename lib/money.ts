/**
 * Money helpers. Every amount in the app is an INTEGER number of paise
 * (₹150.50 → 15050). Conversion to and from rupees happens only here, at the UI edge,
 * and string parsing never goes through floating point.
 */

export type Paise = number;

/** ₹100 crore — far above any personal transaction; guards against typos like extra zeros. */
export const MAX_AMOUNT_PAISE: Paise = 100_00_00_000_00;

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrWithPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

const plainNumber = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function isPaise(value: unknown): value is Paise {
  return typeof value === "number" && Number.isSafeInteger(value);
}

/** ₹1,00,000 — whole rupees, Indian digit grouping. */
export function formatINR(paise: Paise): string {
  return inr.format(paise / 100);
}

/** ₹150.50 — exact, for places where paise matter (edit fields, CSV preview). */
export function formatINRExact(paise: Paise): string {
  return inrWithPaise.format(paise / 100);
}

/** ₹150 or ₹150.50 — whole rupees unless there are paise, for a single entry's amount. */
export function formatINREntry(paise: Paise): string {
  return paise % 100 === 0 ? formatINR(paise) : formatINRExact(paise);
}

/** ₹1.2L / ₹45K — for chart axes where space is tight. */
export function formatINRCompact(paise: Paise): string {
  return inrCompact.format(paise / 100);
}

/** "+₹500" / "−₹500" — for differences ("₹300 more than last month"). */
export function formatINRSigned(paise: Paise): string {
  if (paise === 0) return formatINR(0);
  const sign = paise > 0 ? "+" : "−";
  return sign + formatINR(Math.abs(paise));
}

/** 1,00,000.5 — number with Indian grouping and no currency symbol (for inputs). */
export function formatRupeesPlain(paise: Paise): string {
  return plainNumber.format(paise / 100);
}

const AMOUNT_PATTERN = /^(\d+)(?:\.(\d{0,2}))?$/;

/**
 * Parse what a person typed ("1,500", "₹ 150.5", "99.99") into paise.
 * Returns null for anything that is not a clean non-negative amount with at most 2 decimals.
 * Never uses floating point: "0.29" → 29, not 28.999….
 */
export function parseAmountToPaise(input: string): Paise | null {
  const cleaned = input.replace(/[₹,\s]/g, "").replace(/^rs\.?/i, "");
  if (cleaned === "" || cleaned === ".") return null;
  const match = AMOUNT_PATTERN.exec(cleaned.startsWith(".") ? `0${cleaned}` : cleaned);
  if (!match) return null;
  const rupees = match[1] ?? "0";
  const fraction = (match[2] ?? "").padEnd(2, "0");
  const paise = Number(rupees) * 100 + Number(fraction);
  if (!Number.isSafeInteger(paise)) return null;
  return paise;
}

/** Convert a rupee number (e.g. from a CSV column already parsed) to paise, rounding half away from zero. */
export function rupeesToPaise(rupees: number): Paise {
  if (!Number.isFinite(rupees)) throw new RangeError("Amount must be a finite number");
  const abs = Math.abs(rupees);
  // Shift the decimal point in the number's shortest decimal text ("1.005" → "1.005e2" → 100.5),
  // so binary float error can't push a half down (1.005 * 100 is 100.49999…, toFixed(2) is "1.00").
  // Numbers that already print in exponent form (1e-7, 1e21) fall back to plain multiplication.
  const shifted = Number(`${abs}e2`);
  const paise = Math.round(Number.isFinite(shifted) ? shifted : abs * 100);
  return rupees < 0 ? -paise : paise;
}

export function paiseToRupees(paise: Paise): number {
  return paise / 100;
}

/** Value to pre-fill an amount input with: "150" or "150.50" (no grouping, no symbol). */
export function paiseToInput(paise: Paise | null | undefined): string {
  if (paise == null) return "";
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rest = abs % 100;
  return rest === 0 ? `${sign}${rupees}` : `${sign}${rupees}.${String(rest).padStart(2, "0")}`;
}

/** Sum a list of paise values safely (integers in, integer out). */
export function sumPaise(values: Iterable<Paise>): Paise {
  let total = 0;
  for (const v of values) total += v;
  return total;
}

/** Whole-number percentage for display: 0.6234 → "62%". */
export function formatPercent(ratio: number | null | undefined): string {
  if (ratio == null || !Number.isFinite(ratio)) return "—";
  return `${Math.round(ratio * 100)}%`;
}
