'use client';
import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const ICON_THEMES = {
  'text-indigo-500': 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  'text-indigo-400': 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  'text-purple-500': 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  'text-purple-400': 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
  'text-rose-500': 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  'text-rose-400': 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
  'text-emerald-500': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  'text-emerald-400': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  'text-cyan-500': 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
  'text-cyan-400': 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
  'text-amber-500': 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  'text-amber-400': 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
};

const ACCENT_GRADIENTS = {
  'text-indigo-500': 'from-indigo-500/40 via-indigo-500/20 to-transparent',
  'text-indigo-400': 'from-indigo-500/40 via-indigo-500/20 to-transparent',
  'text-purple-500': 'from-purple-500/40 via-purple-500/20 to-transparent',
  'text-purple-400': 'from-purple-500/40 via-purple-500/20 to-transparent',
  'text-rose-500': 'from-rose-500/40 via-rose-500/20 to-transparent',
  'text-rose-400': 'from-rose-500/40 via-rose-500/20 to-transparent',
  'text-emerald-500': 'from-emerald-500/40 via-emerald-500/20 to-transparent',
  'text-emerald-400': 'from-emerald-500/40 via-emerald-500/20 to-transparent',
  'text-cyan-500': 'from-cyan-500/40 via-cyan-500/20 to-transparent',
  'text-cyan-400': 'from-cyan-500/40 via-cyan-500/20 to-transparent',
  'text-amber-500': 'from-amber-500/40 via-amber-500/20 to-transparent',
  'text-amber-400': 'from-amber-500/40 via-amber-500/20 to-transparent',
};

export default function KpiCard({
  label,
  value,
  subtitle,
  icon: Icon,
  color = 'text-indigo-500',
  trend,
  trendDirection = 'up',
  badge,
  badgeColor = 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700',
  highlight = false,
  highlightColor = 'border-rose-500/50 bg-rose-50/40 dark:bg-rose-950/20 shadow-rose-500/10 ring-1 ring-rose-500/30',
  onClick,
  className = ''
}) {
  const isClickable = Boolean(onClick);
  const iconTheme = ICON_THEMES[color] || 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20';
  const topAccent = ACCENT_GRADIENTS[color] || 'from-indigo-500/40 via-indigo-500/20 to-transparent';

  return (
    <div
      onClick={onClick}
      className={`kpi-card relative p-4 rounded-2xl flex flex-col justify-between min-w-0 transition-all duration-200 group bg-white dark:bg-[#101a36] border border-slate-200/80 dark:border-slate-800 shadow-[0_2px_10px_-2px_rgba(15,23,42,0.06),0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.5),inset_0_1px_0_0_rgba(255,255,255,0.06)] hover:shadow-lg hover:border-indigo-500/40 dark:hover:border-indigo-500/50 ${
        highlight ? highlightColor : ''
      } ${isClickable ? 'cursor-pointer hover:-translate-y-1' : ''} ${className}`}
    >
      {/* Top ambient color accent line */}
      <div className={`absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r ${topAccent} pointer-events-none group-hover:opacity-100 transition-opacity`} />

      {/* Top row: Label & Icon */}
      <div className="flex items-center justify-between gap-2 relative z-10">
        <span
          className="text-xs font-semibold text-slate-500 dark:text-slate-400 tracking-wide truncate"
          title={label}
        >
          {label}
        </span>
        {Icon && (
          <div
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl border flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 ${iconTheme} ${
              isClickable ? 'group-hover:scale-110' : ''
            }`}
          >
            <Icon size={15} className="shrink-0" />
          </div>
        )}
      </div>

      {/* Middle row: Primary Value & Trend/Badge */}
      <div className="mt-3 flex items-baseline justify-between gap-1.5 min-w-0 relative z-10">
        <div
          className="text-2xl sm:text-[26px] font-black text-slate-900 dark:text-white tracking-tight leading-none whitespace-nowrap truncate min-w-0"
          title={typeof value === 'string' ? value : undefined}
        >
          {value}
        </div>

        {trend && (
          <span
            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full flex items-center gap-1 shrink-0 whitespace-nowrap ${
              trendDirection === 'down'
                ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20'
                : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
            }`}
          >
            {trendDirection === 'down' ? <TrendingDown size={10} /> : <TrendingUp size={10} />}
            {trend}
          </span>
        )}

        {badge && !trend && (
          <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 border whitespace-nowrap ${badgeColor}`}>
            {badge}
          </span>
        )}
      </div>

      {/* Bottom row: Subtitle / Breakdown text */}
      {subtitle && (
        <div
          className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 font-medium relative z-10 flex items-center gap-1 truncate"
          title={subtitle}
        >
          <span className="truncate">{subtitle}</span>
        </div>
      )}
    </div>
  );
}
