import React, { InputHTMLAttributes, forwardRef, useId, useState } from 'react';
import { AlertCircle, ArrowUp, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

const InputPrimitive = React.forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      data-slot="input"
      className={cn(
        'flex h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-xs outline-none transition-[color,box-shadow] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20',
        className
      )}
      {...props}
    />
  )
);
InputPrimitive.displayName = 'InputPrimitive';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
  authStyle?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className = '',
      label,
      hint,
      error,
      icon,
      authStyle = false,
      onKeyDown,
      onKeyUp,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = props.id ?? generatedId;
    const hintId = `${inputId}-hint`;
    const errorId = `${inputId}-error`;
    const [showPassword, setShowPassword] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);
    const isPassword = props.type === 'password';
    const inputType = isPassword && showPassword ? 'text' : props.type;

    const describedByParts = [
      props['aria-describedby'],
      hint ? hintId : undefined,
      error ? errorId : undefined,
    ].filter(Boolean);

    const checkCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (isPassword && typeof event.getModifierState === 'function') {
        setCapsLockOn(event.getModifierState('CapsLock'));
      }
    };

    return (
      <div className="w-full">
        {label && !authStyle && (
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label htmlFor={inputId} className="block text-sm font-bold text-[#14214a]">
              {label}
            </label>
            {hint && (
              <span id={hintId} className="text-xs font-medium text-[#6b7699]">
                {hint}
              </span>
            )}
          </div>
        )}
        <div className="relative">
          {icon && (
            <div className="pointer-events-none absolute left-3.5 top-1/2 flex -translate-y-1/2 items-center text-slate-400">
              {icon}
            </div>
          )}
          {label && authStyle && (
            <label htmlFor={inputId} className="absolute left-5 top-3 z-10 text-xs font-bold text-slate-500">
              {label}
            </label>
          )}
          <InputPrimitive
            ref={ref}
            id={inputId}
            aria-describedby={describedByParts.length ? describedByParts.join(' ') : undefined}
            aria-invalid={props['aria-invalid'] ?? (error ? true : undefined)}
            onKeyDown={(event) => {
              checkCapsLock(event);
              onKeyDown?.(event);
            }}
            onKeyUp={(event) => {
              checkCapsLock(event);
              onKeyUp?.(event);
            }}
            onFocus={(event) => {
              onFocus?.(event);
            }}
            onBlur={(event) => {
              if (capsLockOn) setCapsLockOn(false);
              onBlur?.(event);
            }}
            className={cn(
              'glass-input flex w-full border bg-white text-slate-900 ring-offset-background placeholder:text-[#6b7699] focus-visible:outline-none focus-visible:bg-white focus-visible:border-[#3b62c4] focus-visible:ring-4 focus-visible:ring-[#3b62c4]/20 transition-all',
              authStyle
                ? 'h-16 rounded-2xl border-slate-200/90 px-5 pb-1.5 pt-6 text-base placeholder:text-transparent'
                : 'h-12 rounded-xl border-[#e3e8f6] px-4 py-2 text-[15px]',
              icon && 'pl-10',
              isPassword && 'pr-11',
              error && 'border-rose-500 focus-visible:border-rose-500 focus-visible:ring-rose-500/15',
              className
            )}
            {...props}
            type={inputType}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b62c4]"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
            </button>
          )}
        </div>
        {capsLockOn && !error && (
          <p role="status" className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
            <ArrowUp className="h-3 w-3" aria-hidden="true" />
            Caps Lock is on
          </p>
        )}
        {error && (
          <p id={errorId} className="mt-1.5 flex items-center gap-1 text-[13px] font-semibold text-[#d9534f]">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
