'use client';
import React from 'react';
import {
  Layers,
  BookOpen,
  ArrowRight,
  Sparkles,
  Bookmark
} from 'lucide-react';

export default function DashboardLibrarianShelfTelemetry({
  categories = [],
  inventory = {},
  overview = {},
  popular = [],
  navigate
}) {
  const o = overview || {};
  const catList = Array.isArray(categories) ? categories : [];
  const popularList = Array.isArray(popular) ? popular : [];
  const lowStock = inventory?.lowStockTitles || 0;

  const totalCopies = Number(o.totalCopies) || 0;
  const availableCopies = Number(o.availableBooks) || 0;
  const issuedCopies = Number(o.booksIssued) || 0;
  const reservedCopies = Number(o.reservedCopies) || 0;
  const lostDamaged = Number(o.lostDamagedCopies) || 0;

  // Calculate shelf capacity utilization
  const shelfCapacityPct = totalCopies > 0 ? Math.min(100, Math.round((issuedCopies + reservedCopies) / totalCopies * 100)) : 0;
  const healthRate = totalCopies > 0 ? Math.max(0, Math.round(((totalCopies - lostDamaged) / totalCopies) * 100)) : 100;

  return (
    <div className="glass-card p-4 sm:p-5 border-cyan-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Layers size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Collection Classification &amp; Shelf Health
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Librarian shelf bay capacity, category distribution &amp; copy condition
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate?.('shelves')}
            className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Shelf Bays</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Capacity & Health Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-xl bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/20">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Circulation Load
          </div>
          <div className="text-lg font-black text-cyan-700 dark:text-cyan-300 mt-1 flex items-baseline gap-1">
            {shelfCapacityPct}%
            <span className="text-[10px] font-normal text-slate-400">in circulation</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Copy Health
          </div>
          <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-1 flex items-baseline gap-1">
            {healthRate}%
            <span className="text-[10px] font-normal text-slate-400">serviceable</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Low Shelf Stock
          </div>
          <div className="text-lg font-black text-amber-600 dark:text-amber-400 mt-1 flex items-baseline gap-1">
            {lowStock}
            <span className="text-[10px] font-normal text-slate-400">titles ≤1 copy</span>
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-rose-500/5 dark:bg-rose-500/10 border border-rose-500/20">
          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase">
            Damaged / Lost
          </div>
          <div className="text-lg font-black text-rose-600 dark:text-rose-400 mt-1 flex items-baseline gap-1">
            {lostDamaged}
            <span className="text-[10px] font-normal text-slate-400">copies flagged</span>
          </div>
        </div>
      </div>

      {/* Category Classification Breakdown */}
      <div className="space-y-2 flex-1">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
          <span>Top Catalog Categories</span>
          <span className="text-[10px] text-slate-400 font-normal">Active title distribution</span>
        </div>

        {catList.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
            No categorized catalog items found.
          </div>
        ) : (
          <div className="space-y-2">
            {catList.slice(0, 4).map((cat, idx) => {
              const maxCount = Math.max(...catList.map(c => Number(c.count) || 1), 1);
              const count = Number(cat.count) || 0;
              const pct = Math.round((count / maxCount) * 100);

              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 truncate">
                      <Bookmark size={12} className="text-cyan-500 shrink-0" />
                      {cat.category || 'General'}
                    </span>
                    <span className="font-bold text-slate-700 dark:text-slate-300 shrink-0">
                      {count} {count === 1 ? 'title' : 'titles'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Librarian Jump Shortcuts */}
      <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between gap-2">
        <button
          onClick={() => navigate?.('books')}
          className="flex-1 py-1.5 px-2.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <BookOpen size={13} className="text-indigo-500" />
          <span>Catalog Master</span>
        </button>
        <button
          onClick={() => navigate?.('shelves')}
          className="flex-1 py-1.5 px-2.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Layers size={13} className="text-cyan-500" />
          <span>Shelf Bay Audit</span>
        </button>
        <button
          onClick={() => navigate?.('digital_library')}
          className="flex-1 py-1.5 px-2.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Sparkles size={13} className="text-purple-500" />
          <span>Digital DRM</span>
        </button>
      </div>
    </div>
  );
}
