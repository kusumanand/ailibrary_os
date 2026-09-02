import React from 'react';

const VARIANTS = {
  success: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  warning: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  danger: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
  info: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  purple: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  neutral: 'bg-slate-500/10 text-slate-400 border-slate-500/20'
};

export default function Badge({ children, variant = 'neutral', size = 'sm' }) {
  const sizeClasses = size === 'xs' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-semibold';
  const colorClass = VARIANTS[variant] || VARIANTS.neutral;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border ${sizeClasses} ${colorClass}`}>
      {children}
    </span>
  );
}
