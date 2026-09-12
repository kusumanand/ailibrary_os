'use client';

import { Sparkles, ArrowRight, BookOpen, ShieldCheck, Zap } from 'lucide-react';
import Link from 'next/link';

export default function FutureCtaBanner() {
  return (
    <section className="relative z-10 py-16 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 bg-transparent overflow-hidden transition-colors duration-200">
      {/* Glow effects - subtle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[700px] h-[300px] bg-gradient-to-r from-purple-500/5 via-indigo-500/5 to-cyan-500/5 dark:from-purple-600/10 dark:via-indigo-600/10 dark:to-cyan-500/10 rounded-full blur-[180px] pointer-events-none opacity-30" />

      <div className="max-w-5xl mx-auto relative rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-2xl p-6 sm:p-12 lg:p-14 text-center shadow-2xl shadow-purple-500/10 dark:shadow-2xl overflow-hidden">
        {/* Decorative Grid Mesh */}
        <div className="absolute inset-0 bg-[radial-gradient(#6366f115_1px,transparent_1px)] [background-size:24px_24px] opacity-70 pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 sm:mb-6 shadow-sm backdrop-blur-md">
            <Sparkles size={13} className="text-purple-600 dark:text-cyan-400 animate-pulse" />
            Ready for Next-Gen Operations
          </div>

          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15] mb-3 sm:mb-4">
            The Future of Libraries<br />
            <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">
              Is Intelligent.
            </span>
          </h2>

          <p className="text-xs sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto mb-6 sm:mb-8 font-normal leading-relaxed">
            No complex setup. One platform. Infinite possibilities. Upgrade your institution to an autonomous AI operating system today.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4">
            <Link
              href="/signup"
              className="inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-xl shadow-purple-600/30 hover:shadow-2xl hover:shadow-purple-500/40 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
            >
              <span>Build Your Intelligent Library</span> <ArrowRight size={16} />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3.5 sm:py-4 rounded-xl border border-slate-200 dark:border-white/15 bg-white/90 dark:bg-[#0c142b]/90 hover:bg-slate-50 dark:hover:bg-[#121c3d] text-slate-800 dark:text-slate-200 hover:border-purple-400 dark:hover:border-cyan-400 hover:text-purple-600 dark:hover:text-cyan-300 font-bold text-xs sm:text-sm transition-all shadow-sm"
            >
              Institutional Login
            </Link>
          </div>

          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 sm:gap-6 text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 font-medium pt-5 sm:pt-6 border-t border-slate-200 dark:border-white/10">
            <span className="flex items-center gap-1.5">
              <Zap size={13} className="text-purple-600 dark:text-cyan-400" /> Instant Cloud Deployment
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-emerald-600 dark:text-emerald-400" /> Isolated Tenant Database
            </span>
            <span className="flex items-center gap-1.5">
              <BookOpen size={13} className="text-purple-600 dark:text-purple-400" /> Zero Migration Downtime
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

