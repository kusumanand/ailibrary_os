'use client';
import React from 'react';
import { RotateCcw, ArrowRight, TrendingUp, BookCheck, RefreshCw, BookmarkCheck } from 'lucide-react';

export default function DashboardCirculationAnalytics({
  activity = [],
  range = '30d',
  setRange,
  loading = false,
  navigate
}) {
  const activityList = Array.isArray(activity) ? activity : [];

  // Aggregations
  const totalIssued = activityList.reduce((acc, curr) => acc + (Number(curr.issued) || 0), 0);
  const totalReturned = activityList.reduce((acc, curr) => acc + (Number(curr.returned) || 0), 0);
  const totalRenewed = activityList.reduce((acc, curr) => acc + (Number(curr.renewed) || 0), 0);
  const totalReservations = activityList.reduce((acc, curr) => acc + (Number(curr.reservations) || 0), 0);

  // Maximum value for chart scaling
  const maxDayTotal = Math.max(
    ...activityList.map(d => (Number(d.issued) || 0) + (Number(d.returned) || 0) + (Number(d.renewed) || 0)),
    10
  );

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <TrendingUp size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Circulation &amp; Loan Velocity
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Real-time telemetry of issues, returns, renewals &amp; hold requests
          </p>
        </div>

        <div className="flex items-center gap-2">
          {typeof setRange === 'function' && (
            <div className="flex items-center bg-slate-100 dark:bg-white/5 p-0.5 rounded-xl border border-slate-200/60 dark:border-white/10">
              {['7d', '30d', '90d'].map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                    range === r
                      ? 'bg-white dark:bg-[#0b1120] text-purple-600 dark:text-purple-400 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {r === '7d' ? '7 Days' : r === '30d' ? '30 Days' : '90 Days'}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => navigate?.('circulation')}
            className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Circulation Desk</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Summary Micro-Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-xl bg-purple-500/5 dark:bg-purple-500/10 border border-purple-500/20">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[10px] font-semibold uppercase">
            <span>Issued</span>
            <RotateCcw size={12} className="text-purple-500" />
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {totalIssued.toLocaleString()}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[10px] font-semibold uppercase">
            <span>Returned</span>
            <BookCheck size={12} className="text-emerald-500" />
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {totalReturned.toLocaleString()}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[10px] font-semibold uppercase">
            <span>Renewed</span>
            <RefreshCw size={12} className="text-amber-500" />
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {totalRenewed.toLocaleString()}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/20">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[10px] font-semibold uppercase">
            <span>Holds</span>
            <BookmarkCheck size={12} className="text-cyan-500" />
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {totalReservations.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Activity Bar Visualizer */}
      <div className="flex-1 flex flex-col justify-end space-y-2 pt-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
          <span>Daily Trend ({range})</span>
          <div className="flex items-center gap-3 text-[10px]">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-purple-500 inline-block" /> Issued
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-emerald-500 inline-block" /> Returned
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-sm bg-amber-500 inline-block" /> Renewed
            </span>
          </div>
        </div>

        {activityList.length === 0 ? (
          <div className="h-36 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
            No circulation activity recorded for this period.
          </div>
        ) : (
          <div className="h-36 flex items-end gap-1.5 sm:gap-2 px-1 pt-4 pb-1 overflow-x-auto custom-scrollbar">
            {activityList.map((item, idx) => {
              const issued = Number(item.issued) || 0;
              const returned = Number(item.returned) || 0;
              const renewed = Number(item.renewed) || 0;
              const dayTotal = issued + returned + renewed;
              const heightPercent = Math.min(100, Math.max(8, (dayTotal / maxDayTotal) * 100));

              const formattedDay = item.day ? new Date(item.day).toLocaleDateString('en-US', { day: 'numeric', month: 'short' }) : '';

              return (
                <div key={idx} className="flex-1 min-w-[20px] flex flex-col items-center gap-1 group relative">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-1 hidden group-hover:flex flex-col items-center z-20 pointer-events-none">
                    <div className="bg-slate-900 text-white text-[10px] py-1 px-2 rounded-md shadow-lg whitespace-nowrap">
                      <p className="font-bold">{formattedDay}</p>
                      <p className="text-purple-300">Issued: {issued}</p>
                      <p className="text-emerald-300">Returned: {returned}</p>
                      <p className="text-amber-300">Renewed: {renewed}</p>
                    </div>
                  </div>

                  {/* Bar */}
                  <div
                    className="w-full rounded-t-sm flex flex-col-reverse overflow-hidden transition-all duration-300 bg-slate-200 dark:bg-slate-800"
                    style={{ height: `${heightPercent}%` }}
                  >
                    {issued > 0 && (
                      <div
                        style={{ height: `${(issued / (dayTotal || 1)) * 100}%` }}
                        className="w-full bg-purple-500 transition-all"
                      />
                    )}
                    {returned > 0 && (
                      <div
                        style={{ height: `${(returned / (dayTotal || 1)) * 100}%` }}
                        className="w-full bg-emerald-500 transition-all"
                      />
                    )}
                    {renewed > 0 && (
                      <div
                        style={{ height: `${(renewed / (dayTotal || 1)) * 100}%` }}
                        className="w-full bg-amber-500 transition-all"
                      />
                    )}
                  </div>

                  {/* Date label on every few bars */}
                  {(idx % Math.ceil(activityList.length / 7) === 0 || idx === activityList.length - 1) && (
                    <span className="text-[9px] text-slate-400 font-mono truncate w-full text-center">
                      {item.day ? new Date(item.day).getDate() : ''}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
