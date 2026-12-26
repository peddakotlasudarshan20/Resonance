/** Quotes every cell, and disarms text a spreadsheet would run as a formula. */
export const toCsv = (rows: (string | number)[][]) =>
  "\ufeff" + rows.map((r) => r.map((c) => `"${String(c).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`).join(",")).join("\r\n");
