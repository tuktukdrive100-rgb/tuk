export type ExportColumn<T> = {
  header: string;
  value: (row: T) => unknown;
};

const toCell = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  let s: string;
  if (v instanceof Date) s = isNaN(v.getTime()) ? "" : v.toLocaleString("en-US", { timeZone: "Asia/Colombo" });
  else if (typeof v === "object" && v !== null && "toDate" in v && typeof (v as { toDate: unknown }).toDate === "function") {
    // Firestore Timestamp
    s = (v as { toDate: () => Date }).toDate().toLocaleString("en-US", { timeZone: "Asia/Colombo" });
  } else if (Array.isArray(v)) s = v.join(", ");
  else if (typeof v === "object") s = JSON.stringify(v);
  else s = String(v);

  // Prevent spreadsheet formula injection from user-entered text (numbers like -5 are left alone)
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;

  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Downloads `rows` as a CSV file that opens directly in Excel / Google Sheets. */
export function exportToCsv<T>(filename: string, columns: ExportColumn<T>[], rows: T[]) {
  const lines = [
    columns.map((c) => toCell(c.header)).join(","),
    ...rows.map((row) => columns.map((c) => toCell(c.value(row))).join(",")),
  ];

  // BOM so Excel detects UTF-8 (names with non-ASCII characters)
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `${filename}-${date}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
