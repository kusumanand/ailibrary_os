'use client';
import React from 'react';
import { BrainCircuit, Sparkles, ArrowRight, Bot, Zap, TrendingUp, AlertCircle } from 'lucide-react';

export default function DashboardAiInsights({
  insights = {},
  navigate,
  onOpenAiDrawer,
  activeRole = '',
  user = null
}) {
  const normRole = (activeRole || user?.role || 'tenant_admin').toLowerCase();
  const isStaffWithoutAdmin = ['librarian', 'assistant_librarian'].includes(normRole);

  const recommendations = Array.isArray(insights?.recommendations) ? insights.recommendations : [];
  const executiveSummary = insights?.executiveSummary || 'Library telemetry operating within standard bounds.';
  const isRealAi = insights?.provenance === 'REAL_AI_RESPONSE';

  const handleActionClick = (rec) => {
    if (rec.href) {
      const clean = rec.href.replace('/tenant/', '');
      if (clean === 'procurement' && isStaffWithoutAdmin) {
        navigate?.('books');
      } else {
        navigate?.(clean);
      }
    } else if (rec.action?.toLowerCase().includes('procurement')) {
      if (isStaffWithoutAdmin) {
        navigate?.('books');
      } else {
        navigate?.('erp');
      }
    } else {
      navigate?.('books');
    }
  };

  return (
    <div className="glass-card p-4 sm:p-5 border-purple-500/30 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <BrainCircuit size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              LIBRARICORE AI Intelligence &amp; Forecasts
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Autonomous circulation velocity analysis &amp; inventory optimization
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25 flex items-center gap-1">
            <Zap size={10} className="text-purple-500 animate-pulse" />
            {isRealAi ? 'LLM Synthesis' : 'Telemetry AI'}
          </span>
        </div>
      </div>

      {/* Executive Summary Card */}
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-purple-500/10 via-indigo-500/5 to-purple-500/10 border border-purple-500/20 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold text-purple-700 dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles size={12} />
            Executive Synthesis
          </span>
          <button
            onClick={onOpenAiDrawer}
            className="text-[11px] font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Ask Copilot</span>
            <ArrowRight size={11} />
          </button>
        </div>

        <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
          {executiveSummary}
        </p>
      </div>

      {/* Actionable Recommendations */}
      <div className="space-y-2.5 flex-1">
        <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
          Optimization Recommendations
        </div>

        {recommendations.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
            Zero anomalies detected. Inventory velocity is optimally balanced.
          </div>
        ) : (
          <div className="space-y-2">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-3 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-1.5 hover:border-purple-500/30 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-purple-200">
                    {rec.title}
                  </h4>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[9px] font-bold shrink-0 ${
                      rec.impact === 'High'
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                        : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20'
                    }`}
                  >
                    {rec.impact} Priority
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {rec.description}
                </p>

                <div className="pt-1">
                  <button
                    onClick={() => handleActionClick(rec)}
                    className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{rec.action || 'View Recommendations'}</span>
                    <ArrowRight size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
