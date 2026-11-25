import React, { useMemo } from 'react';
import { Check, Circle } from 'lucide-react';

interface PasswordStrengthProps {
  password: string;
  id?: string;
}

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'] as const;
const STRENGTH_BAR_COLORS = [
  '',
  'bg-rose-500',
  'bg-amber-500',
  'bg-[#3b62c4]',
  'bg-[#1f9d6a]',
] as const;

export const PasswordStrength: React.FC<PasswordStrengthProps> = ({ password, id }) => {
  const rules = useMemo(
    () => [
      { key: 'length', label: '8+ characters', met: password.length >= 8 },
      { key: 'upper', label: 'Uppercase letter', met: /[A-Z]/.test(password) },
      { key: 'number', label: 'Number', met: /\d/.test(password) },
      { key: 'symbol', label: 'Symbol (!@#…)', met: /[^A-Za-z0-9]/.test(password) },
    ],
    [password]
  );

  const score = password ? rules.filter((r) => r.met).length : 0;
  const label = STRENGTH_LABELS[score];

  return (
    <div id={id} className="space-y-2">
      <div className="auth-password-hint flex items-center justify-between gap-2">
        <div
          className="auth-strength-meter"
          role="progressbar"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={4}
          aria-label={`Password strength: ${label || 'Empty'}`}
        >
          {[1, 2, 3, 4].map((level) => (
            <span
              key={level}
              className={`transition-colors duration-200 ${
                level <= score ? `is-filled ${STRENGTH_BAR_COLORS[score]}` : ''
              }`}
            />
          ))}
        </div>
        <span
          className={`text-xs font-bold transition-colors ${
            score === 0
              ? 'text-[#6b7699]'
              : score === 1
                ? 'text-rose-600'
                : score === 2
                  ? 'text-amber-600'
                  : score === 3
                    ? 'text-[#3b62c4]'
                    : 'text-[#1f9d6a]'
          }`}
        >
          {label || 'At least 8 characters'}
        </span>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]" aria-label="Password requirements">
        {rules.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-1.5 font-medium transition-colors ${
              rule.met ? 'text-[#1f9d6a]' : 'text-[#6b7699]'
            }`}
          >
            {rule.met ? (
              <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="h-2.5 w-2.5 shrink-0 opacity-50" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
