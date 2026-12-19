/**
 * Download rows as a CSV file (opens in Excel), for a screen's "Export" button:
 *   downloadCsv("stock-ledger.csv", ["Date", "Item"], rows.map((r) => [r.date, r.item_code]));
 * Values are written as they are given; format numbers and dates before passing them.
 */
export function downloadCsv(filename: string, header: string[], rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const text = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  // The byte order mark makes Excel read the file as UTF-8 (₹, non-English names).
  const blob = new Blob(["\uFEFF", text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
