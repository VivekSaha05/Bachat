import { describe, expect, it } from "vitest";
import { parseCsv, plainText, safeText, toCsv } from "@/lib/csv";

describe("parseCsv", () => {
  it("reads quotes, separators and new lines inside cells", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\r\n"two\nlines",,x\r\n')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["two\nlines", "", "x"],
    ]);
  });
  it("skips empty lines, a byte order mark and a missing last new line", () => {
    expect(parseCsv("\uFEFFa,b\n\n,\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    expect(parseCsv("")).toEqual([]);
  });
  it("finds out which separator is used", () => {
    expect(parseCsv('a;b\n"1,2,3";2')).toEqual([
      ["a", "b"],
      ["1,2,3", "2"],
    ]);
    expect(parseCsv("a\tb\n1,5\t2")[1]).toEqual(["1,5", "2"]);
  });
  it("keeps a quote in the middle of a word", () => {
    expect(parseCsv('5" pipe,1')).toEqual([['5" pipe', "1"]]);
  });
});

describe("toCsv", () => {
  it("comes back the same", () => {
    const rows = [
      ["Date", "Note"],
      ["2026-12-01", 'चाय, "₹20"\nwith Ravi'],
    ];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
  it("stops a note from running as a formula, and undoes that", () => {
    for (const note of ["=1+1", "+91 98", "-5", "@home"]) {
      expect(safeText(note)).toBe(`'${note}`);
      expect(plainText(safeText(note))).toBe(note);
    }
    expect(safeText("Lunch")).toBe("Lunch");
    expect(plainText("'tis")).toBe("'tis");
  });
});
