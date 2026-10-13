'use client';
import React from 'react';

/**
 * ModuleSkeleton
 * Single Responsibility: Provides instant, smooth shimmer placeholders for KPI metrics, tables, and panels.
 */
export default function ModuleSkeleton({
  kpis = 4,
  hasTable = true,
  tableRows = 6,
  hasPanels = false
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header & Controls Placeholder */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white/60 dark:bg-[#111a30]/60 p-4 rounded-2xl border border-slate-200/60 dark:border-[#1e293b]/60 backdrop-blur-sm">
        <div className="space-y-2">
          <div className="h-6 w-48 rounded-xl skeleton-shimmer" />
          <div className="h-3.5 w-64 rounded-lg skeleton-shimmer" />
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="h-9 w-28 rounded-xl skeleton-shimmer" />
          <div className="h-9 w-32 rounded-xl skeleton-shimmer" />
        </div>
      </div>

      {/* KPI Cards Grid */}
      {kpis > 0 && (
        <div className={`grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-${Math.min(kpis, 4)} gap-3 sm:gap-4`}>
          {Array.from({ length: kpis }).map((_, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-white/70 dark:bg-[#111a30]/70 border border-slate-200/60 dark:border-[#1e293b]/60 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="h-3 w-20 rounded-md skeleton-shimmer" />
                <div className="h-7 w-7 rounded-lg skeleton-shimmer" />
              </div>
              <div className="h-7 w-28 rounded-lg skeleton-shimmer" />
              <div className="h-2.5 w-36 rounded-md skeleton-shimmer" />
            </div>
          ))}
        </div>
      )}

      {/* Optional Side-by-Side Panels */}
      {hasPanels && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-2xl bg-white/70 dark:bg-[#111a30]/70 border border-slate-200/60 dark:border-[#1e293b]/60 p-5 space-y-4">
            <div className="h-5 w-40 rounded-lg skeleton-shimmer" />
            <div className="h-44 rounded-xl skeleton-shimmer" />
          </div>
          <div className="h-64 rounded-2xl bg-white/70 dark:bg-[#111a30]/70 border border-slate-200/60 dark:border-[#1e293b]/60 p-5 space-y-4">
            <div className="h-5 w-40 rounded-lg skeleton-shimmer" />
            <div className="h-44 rounded-xl skeleton-shimmer" />
          </div>
        </div>
      )}

      {/* Table Placeholder */}
      {hasTable && (
        <div className="rounded-2xl bg-white/80 dark:bg-[#111a30]/80 border border-slate-200/70 dark:border-[#1e293b]/70 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 dark:border-[#1e293b] flex items-center justify-between">
            <div className="h-4 w-36 rounded-lg skeleton-shimmer" />
            <div className="h-8 w-48 rounded-xl skeleton-shimmer" />
          </div>
          <div className="p-4 space-y-3">
            {Array.from({ length: tableRows }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800/40 last:border-none">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full skeleton-shimmer" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-40 rounded-md skeleton-shimmer" />
                    <div className="h-2.5 w-24 rounded-md skeleton-shimmer" />
                  </div>
                </div>
                <div className="h-3.5 w-24 rounded-md skeleton-shimmer hidden sm:block" />
                <div className="h-3.5 w-20 rounded-md skeleton-shimmer hidden md:block" />
                <div className="h-6 w-16 rounded-lg skeleton-shimmer" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
