/** CSV text to rows and back. Knows nothing about money; see csv-entries.ts for that. */

const BOM = "\uFEFF";
const DELIMITERS = [",", ";", "\t"];

/** The separator used most on the first lines: some banks and European Excel use ; or tabs. */
function delimiterOf(text: string): string {
  const start = text
    .split(/\r?\n/, 20)
    .join("\n")
    .replace(/"[^"]*"/g, "");
  const uses = (d: string) => start.split(d).length;
  return DELIMITERS.reduce((best, d) => (uses(d) > uses(best) ? d : best));
}

/** Rows of trimmed cells, with empty lines left out. Quoted cells can hold separators and new lines. */
export function parseCsv(input: string): string[][] {
  const text = input.startsWith(BOM) ? input.slice(1) : input;
  const delimiter = delimiterOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell.trim());
    cell = "";
  };
  const endRow = () => {
    endCell();
    if (row.some((c) => c !== "")) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i] ?? "";
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && cell.trim() === "") {
      cell = "";
      quoted = true;
    } else if (char === delimiter) endCell();
    else if (char === "\n") endRow();
    else if (char !== "\r") cell += char;
  }
  endRow();
  return rows;
}

/** Spreadsheets run cells that start like this as formulas, so a note must not. */
const LOOKS_LIKE_FORMULA = /^[=+\-@\t\r]/;

export const safeText = (text: string) => (LOOKS_LIKE_FORMULA.test(text) ? `'${text}` : text);
/** Undo safeText when reading a file back. */
export const plainText = (text: string) =>
  text.startsWith("'") && LOOKS_LIKE_FORMULA.test(text.slice(1)) ? text.slice(1) : text;

/** With the mark Excel needs to show ₹ and Indian languages correctly. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  const cell = (value: string) =>
    /[",\r\n]|^\s|\s$/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  return BOM + rows.map((row) => row.map(cell).join(",") + "\r\n").join("");
}
