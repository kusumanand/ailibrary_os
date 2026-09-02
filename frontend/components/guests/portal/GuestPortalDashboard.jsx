import React from 'react';
import { Sparkles, ArrowRight, BookOpen, CheckCircle2, Calendar, MapPin, Flame, ChevronRight, Clock, UserPlus } from 'lucide-react';

/**
 * GuestPortalDashboard
 * Single Responsibility: Public library landing banner, key metric statistics, new arrivals preview, and operating hours.
 */
export default function GuestPortalDashboard({
  libraryInfo,
  dashboardData,
  onNavigateTab,
  onOpenBookDetails,
  onNavigateSignup
}) {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-r from-[#0f172a] via-[#1e1b4b] to-[#0f172a] text-white border border-indigo-500/30 relative overflow-hidden shadow-2xl">
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold mb-4 border border-indigo-400/20">
            <Sparkles size={14} className="text-indigo-400" /> Welcome to {libraryInfo?.libraryName || 'Library Portal'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-3 leading-tight">
            Discover Knowledge. <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">AI Powered Catalog.</span>
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed mb-6">
            Explore thousands of public books, research papers, digital e-books, and community workshops. Use our natural language AI Assistant to discover recommendations.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigateTab('catalog')}
              className="btn btn-primary px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"
            >
              Browse Catalog <ArrowRight size={15} />
            </button>
            <button
              onClick={() => onNavigateTab('ai_assistant')}
              className="btn btn-secondary px-5 py-2.5 rounded-xl text-xs font-bold border-white/10 text-white hover:bg-white/10 flex items-center gap-2"
            >
              <Sparkles size={15} className="text-indigo-400" /> Ask AI Assistant
            </button>
          </div>
        </div>
      </div>

      {/* Telemetry Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
            <BookOpen size={22} />
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">{dashboardData?.stats?.totalBooks || 0}</div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Public Books</div>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">{dashboardData?.stats?.availableBooks || 0}</div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Available Copies</div>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center font-bold">
            <Calendar size={22} />
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">{dashboardData?.stats?.totalEvents || 0}</div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Public Events</div>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
            <MapPin size={22} />
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight">{dashboardData?.stats?.totalBranches || 1}</div>
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Branch Locations</div>
          </div>
        </div>
      </div>

      {/* Two Column Section: New Arrivals & Opening Hours */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* New Arrivals Preview (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Flame className="text-amber-500" size={18} /> New Catalog Arrivals
            </h2>
            <button
              onClick={() => onNavigateTab('catalog')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              View All <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {(dashboardData?.newArrivals || []).slice(0, 4).map((book) => (
              <div
                key={book.id}
                onClick={() => onOpenBookDetails(book.id)}
                className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-white/10 hover:border-indigo-500/40 transition-all cursor-pointer group flex gap-4 items-start"
              >
                <div className="w-14 h-18 bg-indigo-500/10 dark:bg-indigo-500/20 rounded-xl flex shrink-0 items-center justify-center text-indigo-500 group-hover:scale-105 transition-transform">
                  <BookOpen size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-500 transition-colors">
                    {book.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">by {book.author}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[10px] font-semibold bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded-md text-slate-600 dark:text-slate-400">
                      {book.category || 'General'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{book.publishYear}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Library Information & Hours Card */}
        <div className="glass-card p-6 rounded-3xl border border-slate-200 dark:border-white/10 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center font-bold">
              <Clock size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold">Operating Hours</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Visitor Timings</p>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-white/5">
              <span className="text-slate-500 dark:text-slate-400">Monday - Saturday</span>
              <span className="font-bold">{libraryInfo?.openingHours?.weekdays}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-white/5">
              <span className="text-slate-500 dark:text-slate-400">Sunday</span>
              <span className="font-bold">{libraryInfo?.openingHours?.sunday}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500 dark:text-slate-400">Holidays</span>
              <span className="font-semibold text-rose-500">{libraryInfo?.openingHours?.holidays}</span>
            </div>
          </div>

          <hr className="border-slate-200 dark:border-white/10" />

          <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-2xl text-xs space-y-2">
            <div className="font-bold text-indigo-600 dark:text-indigo-300 flex items-center gap-1.5">
              <UserPlus size={15} /> Join {libraryInfo?.libraryName}
            </div>
            <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
              Create your member account to hold physical books, access DRM digital publications, and track borrowings.
            </p>
            <button
              onClick={onNavigateSignup}
              className="w-full btn btn-primary py-2 rounded-xl text-xs font-bold mt-2"
            >
              Register Member Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
