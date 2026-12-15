export interface BranchRule {
  condition: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';
  value: unknown;
}

export function evaluateBranchRule(rule: BranchRule, answer: unknown): boolean;
