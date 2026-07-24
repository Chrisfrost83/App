'use client';

import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'md' | 'lg';
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-sky-500 text-slate-950 hover:bg-sky-400 focus-visible:outline-sky-300',
  secondary: 'bg-slate-800 text-slate-50 hover:bg-slate-700 focus-visible:outline-slate-400 border border-slate-600',
  danger: 'bg-red-600 text-white hover:bg-red-500 focus-visible:outline-red-300',
  ghost: 'bg-transparent text-slate-100 hover:bg-slate-800 border border-slate-700',
};

export function Button({ variant = 'primary', size = 'lg', className = '', ...props }: ButtonProps) {
  const sizeClasses = size === 'lg' ? 'px-6 py-4 text-lg' : 'px-4 py-2 text-base';
  return (
    <button
      className={`rounded-xl font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
