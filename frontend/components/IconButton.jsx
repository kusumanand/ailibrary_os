'use client';
import React from 'react';

export default function IconButton({
  icon: Icon,
  onClick,
  label,
  badge = null,
  active = false,
  variant = 'default', // 'default' | 'danger' | 'primary'
  className = ''
}) {
  const variantStyles = {
    default: 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white',
    danger: 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20',
    primary: 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500'
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center relative shrink-0 transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${variantStyles[variant] || variantStyles.default} ${className}`}
    >
      {Icon && <Icon size={21} className="shrink-0 transition-transform duration-150" />}
      {badge !== null && badge !== undefined && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white font-mono text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white dark:ring-[#070b12] animate-pulse">
          {badge}
        </span>
      )}
    </button>
  );
}
