import type { ComponentProps } from 'react';

export const nCard = 'dashboard-card rounded-2xl';

export function Card({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="card" className={`${nCard} ${className}`} {...props} />;
}

export function CardHeader({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-header" className={`px-4 pb-3 pt-4 sm:px-6 sm:pt-5 ${className}`} {...props} />;
}

export function CardTitle({ className = '', ...props }: ComponentProps<'h2'>) {
  return <h2 data-slot="card-title" className={`text-base font-semibold tracking-tight ${className}`} {...props} />;
}

export function CardDescription({ className = '', ...props }: ComponentProps<'p'>) {
  return <p data-slot="card-description" className={`mt-1 text-sm text-neutral-400 ${className}`} {...props} />;
}

export function CardContent({ className = '', ...props }: ComponentProps<'div'>) {
  return <div data-slot="card-content" className={`px-4 pb-4 sm:px-6 sm:pb-5 ${className}`} {...props} />;
}
