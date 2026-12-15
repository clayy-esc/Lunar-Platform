import React, { useId } from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';
import { Label } from './Label';
import { cn } from '@/lib/utils';

interface SwitchProps {
  label?: string;
  description?: string;
  checked?: boolean;
  disabled?: boolean;
  className?: string;
  onCheckedChange?: (checked: boolean) => void;
}

export const Switch: React.FC<SwitchProps> = ({ className, label, description, checked, disabled, onCheckedChange }) => {
  const generatedId = useId();
  const descriptionId = description ? `${generatedId}-description` : undefined;

  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      {(label || description) && (
        <div className="flex flex-col">
          {label && (
            <Label htmlFor={generatedId} className="text-sm font-medium text-foreground">
              {label}
            </Label>
          )}
          {description && (
            <span id={descriptionId} className="text-sm text-muted-foreground">
              {description}
            </span>
          )}
        </div>
      )}
      <SwitchPrimitive.Root
        id={generatedId}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-describedby={descriptionId}
        className="peer relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[state=checked]:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <SwitchPrimitive.Thumb className="pointer-events-none block size-5 translate-x-0.5 rounded-full bg-white shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-[22px]" />
      </SwitchPrimitive.Root>
    </div>
  );
};
