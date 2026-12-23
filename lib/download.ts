/** Save text as a file on this device. Nothing leaves the browser. */
export function downloadText(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Some phones start reading the file a moment later.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
