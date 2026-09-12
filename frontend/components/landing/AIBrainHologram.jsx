'use client';

import { useState, useEffect } from 'react';
import { Brain, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function AIBrainHologram() {
  const [insightIndex, setInsightIndex] = useState(0);

  const insights = [
    {
      title: 'Predictive Acquisition Demand',
      text: 'Science fiction & AI research book demand is projected to increase 19% next month across academic branches.',
      action: '+ Increase Acquisitions (Automated PO draft ready)',
      trend: '+19%',
      confidence: '98.4%',
      tag: 'Acquisition ERP',
    },
    {
      title: 'Dead-Stock Reallocation',
      text: '142 Advanced Calculus titles in North Campus have 0 borrows. Transfer to Engineering Wing recommended.',
      action: '➔ Initiate Inter-Branch Transfer',
      trend: '68% Opt',
      confidence: '96.8%',
      tag: 'Branch Transfer',
    },
    {
      title: 'Peak Checkout Queue Forecast',
      text: 'Exam period spike expected on Thursday 14:00-17:00. Auto-enable Kiosk Express RFID lanes.',
      action: '⚡ Activate Express Lanes',
      trend: '+45%',
      confidence: '99.1%',
      tag: 'Kiosk Routing',
    }
  ];

  // Rotate through insights
  useEffect(() => {
    const timer = setInterval(() => {
      setInsightIndex((prev) => (prev + 1) % insights.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [insights.length]);

  const active = insights[insightIndex];

  return (
    <section className="relative z-10 py-16 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 bg-transparent overflow-hidden transition-colors duration-200">
      {/* Dynamic Cosmic Background Lighting - Ultra Subtle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[600px] h-[350px] sm:h-[600px] bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-cyan-500/5 dark:from-indigo-600/10 dark:via-purple-600/10 dark:to-cyan-600/5 rounded-full blur-[140px] sm:blur-[180px] pointer-events-none opacity-30" />

      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Heading, Description, CTA & Stats */}
          <div className="lg:col-span-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
              <Brain size={13} className="animate-pulse text-purple-600 dark:text-cyan-400" />
              Autonomous Library Cognition
            </div>

            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
              Your Library<br />
              <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">
                Has an AI Brain.
              </span>
            </h2>

            <p className="mt-3 sm:mt-4 text-slate-600 dark:text-slate-300 text-xs sm:text-base leading-relaxed font-normal max-w-xl">
              Turn thousands of books, members, transactions and physical resources into real-time actionable intelligence and automated workflows.
            </p>

            <div className="mt-5 sm:mt-6">
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 sm:px-7 py-3 sm:py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
              >
                <span>Explore AI Engine</span> <ArrowRight size={14} />
              </Link>
            </div>

            {/* Vertical Stats Stack */}
            <div className="mt-8 sm:mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 border-t border-slate-200 dark:border-white/10 pt-4 sm:pt-6">
              <div className="p-2 sm:p-0">
                <div className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-mono">42,810</div>
                <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">Books Analyzed</div>
              </div>
              <div className="p-2 sm:p-0">
                <div className="text-xl sm:text-2xl lg:text-3xl font-black text-purple-600 dark:text-cyan-400 tracking-tight font-mono">8,294</div>
                <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">Active Members</div>
              </div>
              <div className="p-2 sm:p-0">
                <div className="text-xl sm:text-2xl lg:text-3xl font-black text-purple-600 dark:text-purple-400 tracking-tight font-mono">17</div>
                <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">Connected Branches</div>
              </div>
              <div className="p-2 sm:p-0">
                <div className="text-xl sm:text-2xl lg:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight font-mono truncate">126,452</div>
                <div className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">Transactions</div>
              </div>
            </div>
          </div>

          {/* Right Column: AI Insight Projection Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-5 sm:p-8 shadow-xl shadow-purple-500/5 dark:shadow-2xl relative overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-slate-200 dark:border-white/10 mb-4 sm:mb-5">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-600 dark:text-cyan-400">
                    <Sparkles size={15} className="animate-spin" style={{ animationDuration: '8s' }} />
                  </div>
                  <span className="text-xs font-black text-cyan-700 dark:text-cyan-400 tracking-wider uppercase font-mono">AI INSIGHT</span>
                  <span className="text-[9.5px] sm:text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                    {active.tag}
                  </span>
                </div>
                <span className="text-[9.5px] sm:text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-500/30 px-2 py-0.5 rounded-full font-semibold">
                  Confidence: {active.confidence}
                </span>
              </div>

              <h4 className="text-base sm:text-xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
                {active.title}
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4 sm:mb-6 font-normal">
                {active.text}
              </p>

              <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/80 dark:bg-[#080d1e]/80 border border-slate-200/80 dark:border-white/10 mb-5 sm:mb-6 shadow-xs">
                <div className="text-[9.5px] sm:text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">Recommended Strategy</div>
                <div className="text-xs sm:text-sm font-extrabold text-purple-700 dark:text-cyan-300 flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{active.action}</span>
                </div>
              </div>

              {/* Progress switcher tabs & status */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10">
                <div className="flex gap-2">
                  {insights.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setInsightIndex(i)}
                      aria-label={`Select insight ${i + 1}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        insightIndex === i ? 'w-8 bg-purple-600 dark:bg-cyan-400 shadow-sm' : 'w-2.5 bg-slate-300 dark:bg-white/15 hover:bg-slate-400 dark:hover:bg-white/30'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-[9.5px] sm:text-[10px] text-slate-500 dark:text-slate-400 font-mono font-semibold">Live Neural Telemetry Active</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

