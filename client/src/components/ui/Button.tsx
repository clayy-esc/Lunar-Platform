import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', isLoading = false, children, disabled, ...props }, ref) => {
    const baseStyles = 'glass-button inline-flex items-center justify-center rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ring-offset-background';
    
    const variants = {
      primary: 'border border-[#3159c7] bg-[#3159c7] text-white hover:bg-[#284aa9]',
      secondary: 'border border-[#dfe3ea] bg-white text-[#242d3b] hover:bg-[#f7f8fa]',
      ghost: 'text-[#596579] hover:bg-[#f0f2f5] hover:text-[#242d3b]',
      danger: 'border border-[#c83d4d] bg-[#c83d4d] text-white hover:bg-[#ad3040]',
      outline: 'border border-[#dfe3ea] bg-white text-[#242d3b] hover:border-[#c5ccd7] hover:bg-[#f7f8fa]'
    };

    const sizes = {
      sm: 'h-9 px-3.5 text-xs',
      md: 'h-10 px-4',
      lg: 'h-11 px-5',
      icon: 'h-9 w-9 p-0 rounded-lg'
    };

    const classes = `${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`;

    return (
      <button ref={ref} disabled={disabled || isLoading} className={classes} {...props}>
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
