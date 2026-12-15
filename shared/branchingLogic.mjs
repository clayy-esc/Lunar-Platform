export function evaluateBranchRule(rule, answer) {
  if (answer === undefined || answer === null || answer === '') return false;

  const expected = String(rule.value ?? '').trim().toLowerCase();

  if (Array.isArray(answer)) {
    if (answer.length === 0) return false;
    const values = answer.map((item) => String(item ?? '').trim().toLowerCase());
    switch (rule.condition) {
      case 'equals':
        return values.includes(expected);
      case 'not_equals':
        return !values.includes(expected);
      case 'contains':
        return values.some((value) => value.includes(expected));
      default:
        return false;
    }
  }

  const value = String(answer).trim().toLowerCase();
  switch (rule.condition) {
    case 'equals':
      return value === expected;
    case 'not_equals':
      return value !== expected;
    case 'contains':
      return value.includes(expected);
    case 'greater_than': {
      const actualNumber = Number(answer);
      const expectedNumber = Number(rule.value);
      return Number.isFinite(actualNumber) && Number.isFinite(expectedNumber) && actualNumber > expectedNumber;
    }
    case 'less_than': {
      const actualNumber = Number(answer);
      const expectedNumber = Number(rule.value);
      return Number.isFinite(actualNumber) && Number.isFinite(expectedNumber) && actualNumber < expectedNumber;
    }
    default:
      return false;
  }
}
