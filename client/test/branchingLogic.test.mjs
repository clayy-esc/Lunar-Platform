import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBranchRule } from '../../shared/branchingLogic.mjs';

test('branch evaluator handles scalar text and numeric comparisons', () => {
  assert.equal(evaluateBranchRule({ condition: 'equals', value: 'YES' }, ' yes '), true);
  assert.equal(evaluateBranchRule({ condition: 'contains', value: 'blue' }, 'Light blue'), true);
  assert.equal(evaluateBranchRule({ condition: 'greater_than', value: 4 }, '5'), true);
  assert.equal(evaluateBranchRule({ condition: 'less_than', value: 4 }, 5), false);
});

test('branch evaluator handles multi-select answers and empty values', () => {
  assert.equal(evaluateBranchRule({ condition: 'equals', value: 'blue' }, ['Red', 'Blue']), true);
  assert.equal(evaluateBranchRule({ condition: 'not_equals', value: 'blue' }, ['Red', 'Green']), true);
  assert.equal(evaluateBranchRule({ condition: 'contains', value: 'een' }, ['Green']), true);
  assert.equal(evaluateBranchRule({ condition: 'equals', value: 'yes' }, []), false);
  assert.equal(evaluateBranchRule({ condition: 'equals', value: 'yes' }, undefined), false);
});
