import React, { useId } from 'react';
import { Select as SelectPrimitive } from 'radix-ui';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectProps {
  label?: string;
  error?: string;
  options: { label: string; value: string }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  name?: string;
  required?: boolean;
}

export const Select: React.FC<SelectProps> = ({
  className,
  label,
  error,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Select an option',
  disabled,
  name,
  required,
}) => {
  const generatedId = useId();
  const emptyOptionValue = '__lunar_empty_option__';
  const selectValue = value === '' ? emptyOptionValue : value;

  return (
    <div className="w-full">
      {label && (
        <label id={`${generatedId}-label`} className="mb-1.5 block text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      <SelectPrimitive.Root
        value={selectValue}
        defaultValue={defaultValue === '' ? emptyOptionValue : defaultValue}
        onValueChange={(selectedValue) => onValueChange?.(selectedValue === emptyOptionValue ? '' : selectedValue)}
        disabled={disabled}
        name={name}
        required={required}
      >
        <SelectPrimitive.Trigger
          id={generatedId}
          aria-labelledby={label ? `${generatedId}-label` : undefined}
          aria-invalid={error ? true : undefined}
          className={cn(
            'flex h-10 w-full items-center justify-between rounded-md border border-border bg-background px-3 py-2 pr-3 text-sm text-foreground ring-offset-background transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:truncate',
            error && 'border-destructive focus:ring-destructive',
            className
          )}
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className="z-50 max-h-80 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md"
          >
            <SelectPrimitive.Viewport className="p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value === '' ? emptyOptionValue : option.value}
                  className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                >
                  <span className="absolute left-2 flex size-3.5 items-center justify-center">
                    <SelectPrimitive.ItemIndicator>
                      <Check className="size-4" aria-hidden="true" />
                    </SelectPrimitive.ItemIndicator>
                  </span>
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
    </div>
  );
};
