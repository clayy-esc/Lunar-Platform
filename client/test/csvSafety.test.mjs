import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeSpreadsheetCell } from '../../shared/csvSafety.mjs';

test('escapes spreadsheet formula prefixes, including whitespace and controls', () => {
  for (const value of ['=SUM(A1:A2)', '+1+1', '-1+1', '@SUM(A1)', '  =1+1', '\t=1+1', '\r1+1']) {
    assert.equal(escapeSpreadsheetCell(value), `'${value}`);
  }
});

test('preserves ordinary strings and handles nullish values', () => {
  assert.equal(escapeSpreadsheetCell('answer'), 'answer');
  assert.equal(escapeSpreadsheetCell('  answer'), '  answer');
  assert.equal(escapeSpreadsheetCell(null), '');
  assert.equal(escapeSpreadsheetCell(undefined), '');
});
