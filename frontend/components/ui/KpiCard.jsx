'use client';
import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

/**
 * KpiCard Component
 * Single Responsibility: Standardized, compact, information-dense KPI metric card primitive.
 * Designed for modern SaaS dashboards with strict visual hierarchy and zero data overlap.
 */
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
  highlightColor = 'border-rose-500/50 bg-rose-50/50 dark:bg-rose-950/20 shadow-rose-500/10 ring-1 ring-rose-500/30',
  onClick,
  className = ''
}) {
  const isClickable = Boolean(onClick);

  return (
    <div
      onClick={onClick}
      className={`kpi-card p-3.5 sm:p-4 rounded-xl flex flex-col justify-between min-w-0 transition-all duration-200 group ${
        highlight ? highlightColor : ''
      } ${isClickable ? 'cursor-pointer hover:-translate-y-0.5' : ''} ${className}`}
    >
      {/* Subtle top ambient gradient line to frame the card and prevent background merging */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-slate-300/80 dark:via-indigo-500/40 to-transparent group-hover:via-indigo-500/70 transition-all duration-300 pointer-events-none" />

      {/* Top row: Label & Icon */}
      <div className="flex items-center justify-between gap-2 relative z-10">
        <span
          className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider truncate"
          title={label}
        >
          {label}
        </span>
        {Icon && (
          <div
            className={`w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center ${color} shrink-0 shadow-2xs ${
              isClickable ? 'group-hover:scale-105 transition-transform' : ''
            }`}
          >
            <Icon size={14} className="shrink-0" />
          </div>
        )}
      </div>

      {/* Middle row: Primary Value & Trend/Badge */}
      <div className="mt-2.5 flex items-baseline justify-between gap-2 min-w-0 relative z-10">
        <div
          className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate"
          title={typeof value === 'string' ? value : undefined}
        >
          {value}
        </div>

        {trend && (
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shrink-0 ${
              trendDirection === 'down'
                ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20'
                : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
            }`}
          >
            {trendDirection === 'down' ? <TrendingDown size={9} /> : <TrendingUp size={9} />}
            {trend}
          </span>
        )}

        {badge && !trend && (
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${badgeColor}`}>
            {badge}
          </span>
        )}
      </div>

      {/* Bottom row: Subtitle / Breakdown text */}
      {subtitle && (
        <div
          className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 font-medium truncate relative z-10"
          title={subtitle}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
}
