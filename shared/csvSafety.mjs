const formulaPrefix = /^[\u0000-\u0020\uFEFF]*[=+\-@]/;
const leadingControl = /^[\t\r\n]/;

export function escapeSpreadsheetCell(value) {
  const text = String(value ?? '');
  return formulaPrefix.test(text) || leadingControl.test(text) ? `'${text}` : text;
}
