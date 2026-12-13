import type { ReactNode } from 'react';

export type BadgeVariant = 'brand' | 'success' | 'warning' | 'danger' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  brand: 'border-rose-500/30 bg-rose-500/15 text-rose-200',
  success: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  warning: 'border-amber-500/35 bg-amber-500/15 text-amber-200',
  danger: 'border-red-500/35 bg-red-500/15 text-red-200',
  neutral: 'border-white/10 bg-zinc-800/90 text-zinc-300',
};

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
