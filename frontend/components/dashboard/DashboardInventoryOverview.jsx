'use client';
import React from 'react';
import { BookOpen, Layers, AlertTriangle, ArrowRight, Flame } from 'lucide-react';

export default function DashboardInventoryOverview({
  overview = {},
  inventory = {},
  popular = [],
  navigate
}) {
  const o = overview || {};
  const popularBooks = Array.isArray(popular) ? popular : [];
  const lowStock = inventory?.lowStockTitles || 0;

  const totalCopies = Number(o.totalCopies) || 0;
  const availableCopies = Number(o.availableBooks) || 0;
  const issuedCopies = Number(o.booksIssued) || 0;
  const reservedCopies = Number(o.reservedCopies) || 0;
  const lostDamaged = Number(o.lostDamagedCopies) || 0;

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <BookOpen size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Catalog &amp; Inventory Overview
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Physical stock allocation, copy health &amp; top circulating titles
          </p>
        </div>

        <button
          onClick={() => navigate?.('books')}
          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>Catalog</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Physical Stock Distribution Breakdown */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
          <span>Physical Copy Allocation</span>
          <span className="text-slate-400 font-normal">{totalCopies.toLocaleString()} total copies</span>
        </div>

        {/* Multi-segment progress bar */}
        <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 flex overflow-hidden p-0.5 gap-0.5">
          <div
            style={{ width: `${totalCopies > 0 ? (availableCopies / totalCopies) * 100 : 0}%` }}
            className="h-full bg-emerald-500 rounded-sm transition-all"
            title={`Available: ${availableCopies}`}
          />
          <div
            style={{ width: `${totalCopies > 0 ? (issuedCopies / totalCopies) * 100 : 0}%` }}
            className="h-full bg-purple-500 rounded-sm transition-all"
            title={`Issued: ${issuedCopies}`}
          />
          <div
            style={{ width: `${totalCopies > 0 ? (reservedCopies / totalCopies) * 100 : 0}%` }}
            className="h-full bg-cyan-500 rounded-sm transition-all"
            title={`Reserved: ${reservedCopies}`}
          />
          <div
            style={{ width: `${totalCopies > 0 ? (lostDamaged / totalCopies) * 100 : 0}%` }}
            className="h-full bg-rose-500 rounded-sm transition-all"
            title={`Lost/Damaged: ${lostDamaged}`}
          />
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span>Available: <strong>{availableCopies}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
            <span>Issued: <strong>{issuedCopies}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-cyan-500 shrink-0" />
            <span>Reserved: <strong>{reservedCopies}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span>Damaged: <strong>{lostDamaged}</strong></span>
          </div>
        </div>
      </div>

      {/* Top Circulating Titles */}
      <div className="flex-1 space-y-2 pt-1">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
          <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <Flame size={13} />
            High Velocity Titles
          </span>
          {lowStock > 0 && (
            <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-md">
              <AlertTriangle size={10} /> {lowStock} low stock
            </span>
          )}
        </div>

        {popularBooks.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
            No circulation rankings recorded yet.
          </div>
        ) : (
          <div className="space-y-1.5">
            {popularBooks.slice(0, 4).map((b, idx) => (
              <div
                key={b.id || idx}
                onClick={() => navigate?.('books')}
                className="p-2 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 flex items-center justify-between hover:border-indigo-500/30 hover:bg-slate-100/60 dark:hover:bg-white/[0.05] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold text-[10px] flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {b.book || 'Catalog Title'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {b.author || 'Author'} • {b.category || 'General'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20 text-[10px] font-bold">
                    {b.issueCount || 0} loans
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
