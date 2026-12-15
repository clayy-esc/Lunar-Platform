import React from 'react';
import { DropdownMenu as DropdownMenuPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

interface DropdownProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'left' | 'right';
  width?: 'w-48' | 'w-56' | 'w-64' | 'w-auto';
  placement?: 'top' | 'bottom';
}

export const Dropdown: React.FC<DropdownProps> = ({ trigger, children, align = 'right', width = 'w-48', placement = 'bottom' }) => {
  return (
    <DropdownMenuPrimitive.Root>
      <DropdownMenuPrimitive.Trigger asChild>{trigger}</DropdownMenuPrimitive.Trigger>
      <DropdownMenuPrimitive.Portal>
        <DropdownMenuPrimitive.Content
          align={align === 'right' ? 'end' : 'start'}
          side={placement}
          sideOffset={8}
          className={cn(
            'z-50 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl border border-white/90 bg-white/90 p-1.5 text-left shadow-2xl shadow-slate-900/10 ring-1 ring-slate-900/5 backdrop-blur-2xl focus:outline-none',
            width
          )}
        >
          <div className="space-y-0.5">{children}</div>
        </DropdownMenuPrimitive.Content>
      </DropdownMenuPrimitive.Portal>
    </DropdownMenuPrimitive.Root>
  );
};

type DropdownItemProps = Omit<React.HTMLAttributes<HTMLDivElement>, 'onSelect'> & {
  disabled?: boolean;
  destructive?: boolean;
  onSelect?: (event: Event) => void;
};

export const DropdownItem: React.FC<DropdownItemProps> = ({
  children, 
  className = '',
  disabled = false,
  destructive = false,
  ...props 
}) => {
  return (
    <DropdownMenuPrimitive.Item
      disabled={disabled}
      className={cn(
        'block cursor-pointer rounded-xl px-3.5 py-2 text-sm font-semibold outline-none transition-colors focus:bg-slate-100/80 focus:text-slate-900 data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
        destructive ? 'text-rose-600 focus:bg-rose-50 focus:text-rose-600' : 'text-slate-700',
        className
      )}
      {...props}
    >
      {children}
    </DropdownMenuPrimitive.Item>
  );
};

