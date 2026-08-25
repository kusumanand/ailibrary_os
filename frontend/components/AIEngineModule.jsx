'use client';
import React, { useState, useEffect } from 'react';
import { Sparkles, TrendingUp, AlertTriangle, BrainCircuit, ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';

export default function AIEngineModule({ activeTenant }) {
  const isPremium = activeTenant?.tier === 'premium';
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isPremium) return;
    (async () => {
      try {
        const data = await api.get('/ai-engine/summary');
        setSummary(data);
      } catch (err) {
        setErrorMessage(err.message || 'Failed to load AI engine telemetry');
      } finally {
        setIsLoading(false);
      }
    })();
  }, [isPremium]);

  if (!isPremium) {
    return (
      <div className="glass-card p-12 text-center max-w-xl mx-auto my-12 bg-white dark:bg-[#0b1120] border border-purple-500/30">
        <div className="w-14 h-14 rounded-2xl bg-purple-500/10 text-purple-500 flex items-center justify-center mx-auto mb-4">
          <BrainCircuit size={28} />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">AI Predictive Engine Locked</h2>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-2 mb-4 leading-relaxed">
          Circulation demand forecasting, category interest growth velocity, and dead-stock optimization require the <strong className="text-purple-600 dark:text-purple-400">Premium Plan</strong>.
        </p>
        <span className="badge badge-premium text-xs px-3 py-1">
          Current Tier: {(activeTenant?.tier || 'basic').toUpperCase()}
        </span>
      </div>
    );
  }

  if (isLoading) {
    return <div className="text-slate-400 text-xs p-6 font-mono">Analyzing circulation neural patterns...</div>;
  }

  if (errorMessage || !summary) {
    return <div className="text-rose-500 text-xs p-6 font-semibold">{errorMessage || 'No data recorded.'}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles size={24} className="text-purple-500" /> AI Demand & Inventory Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real borrow-trend metrics, dead stock detection & restock triggers
          </p>
        </div>
        <span className="badge badge-premium">
          <BrainCircuit size={13} /> Neural Engine Active
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Demand Trends Card */}
        <div className="glass-card p-6">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-cyan-500" /> Demand Velocity (30-Day Window)
          </h3>

          <div className="space-y-4">
            {summary.trendingCategories?.length === 0 ? (
              <div className="text-xs text-slate-400 text-center py-8">
                Not enough borrowing history recorded yet to build trend vectors.
              </div>
            ) : (
              summary.trendingCategories?.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-extrabold text-slate-900 dark:text-white">{item.category}</span>
                    <span className={`font-mono font-bold ${item.growth.startsWith('-') ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {item.growth}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full"
                      style={{ width: `${item.demandScore}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                    {item.recentBorrows} borrow events in past 30 days
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Dead Stock Matrix Card */}
        <div className="glass-card p-6">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-500" /> Dead Stock Optimization Matrix
          </h3>

          <div className="space-y-3">
            {summary.deadStockAlerts?.length === 0 ? (
              <div className="text-xs text-slate-400 text-center py-8">
                No idle inventory titles flagged for relocation.
              </div>
            ) : (
              summary.deadStockAlerts?.map((ds) => (
                <div key={ds.id} className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-2">
                  <div className="flex justify-between items-start">
                    <strong className="text-slate-900 dark:text-white text-xs">{ds.title}</strong>
                    <span className="badge badge-warning text-[10px]">
                      {ds.lastBorrowedDays === null ? 'Never Borrowed' : `${ds.lastBorrowedDays} Days Idle`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Shelf Copies: {ds.copies}</p>
                  <div className="text-amber-700 dark:text-amber-300 font-bold flex items-center gap-1 text-[11px] pt-1">
                    <ArrowRight size={13} /> Action: {ds.action}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
