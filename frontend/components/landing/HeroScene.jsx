'use client';

import { useState } from 'react';
import {
  Sparkles, Brain, ScanLine, Users, BookOpen,
  ChevronRight, CheckCircle2, BarChart3, Radio,
  Layers, ShieldCheck, Play
} from 'lucide-react';

export default function HeroScene({
  onOpenScan,
  onOpenInsights,
  onOpenBook,
  onOpenMember
}) {
  return (
    <div className="relative w-full max-w-[560px] lg:max-w-none mx-auto select-none py-0">

      {/* Ambient Core Radial Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] h-[75%] bg-gradient-to-tr from-purple-600/20 via-cyan-500/15 to-blue-600/20 rounded-full blur-[80px] pointer-events-none -z-10" />

      {/* Main Relative Container for Laptop, Book Stack, and Floating Cards */}
      <div className="relative w-full h-[360px] sm:h-[390px] lg:h-[420px] flex items-center justify-center">

        {/* ================= SVG Glowing Circuit Lines & Synaptic Nodes ================= */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-10 opacity-75 overflow-visible"
          viewBox="0 0 600 420"
        >
          <defs>
            <linearGradient id="synapseGlowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#818cf8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#c084fc" stopOpacity="0.85" />
            </linearGradient>
            <filter id="nodeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Symmetrical Synaptic Connection Lines from 4 Cards to Laptop Screen */}
          <path d="M 160 55 Q 220 110, 260 160" fill="none" stroke="url(#synapseGlowGrad)" strokeWidth="1.5" strokeDasharray="3 3" filter="url(#nodeGlow)" />
          <path d="M 440 55 Q 380 110, 340 160" fill="none" stroke="url(#synapseGlowGrad)" strokeWidth="1.5" strokeDasharray="3 3" filter="url(#nodeGlow)" />
          <path d="M 110 245 Q 185 240, 240 220" fill="none" stroke="url(#synapseGlowGrad)" strokeWidth="1.5" strokeDasharray="3 3" filter="url(#nodeGlow)" />
          <path d="M 490 245 Q 415 240, 360 220" fill="none" stroke="url(#synapseGlowGrad)" strokeWidth="1.5" strokeDasharray="3 3" filter="url(#nodeGlow)" />

          {/* Pulsing Synaptic Nodes at Card Connections */}
          <circle cx="160" cy="55" r="3" fill="#38bdf8" filter="url(#nodeGlow)" className="animate-ping" style={{ animationDuration: '3s' }} />
          <circle cx="440" cy="55" r="3" fill="#60a5fa" filter="url(#nodeGlow)" className="animate-ping" style={{ animationDuration: '2.5s' }} />
          <circle cx="110" cy="245" r="3" fill="#38bdf8" filter="url(#nodeGlow)" className="animate-ping" style={{ animationDuration: '4s' }} />
          <circle cx="490" cy="245" r="3" fill="#c084fc" filter="url(#nodeGlow)" className="animate-ping" style={{ animationDuration: '3.5s' }} />
        </svg>

        {/* ================= 1. FLOATING CARD: "The Great Gatsby" (Top-Left Tier with Safe Headroom) ================= */}
        <div
          onClick={onOpenBook}
          role="button"
          tabIndex={0}
          className="absolute top-1 sm:top-2 lg:top-3 left-[0%] sm:left-[2%] lg:left-[4%] z-30 cursor-pointer transform hover:-translate-y-1 hover:scale-105 transition-all duration-300 group"
        >
          <div className="flex items-center gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-2xl bg-white/95 dark:bg-[#09112a]/95 border border-slate-200 dark:border-cyan-400/40 hover:border-cyan-400 dark:hover:border-cyan-300 shadow-lg dark:shadow-[0_0_20px_rgba(56,189,248,0.25)] hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(56,189,248,0.45)] backdrop-blur-xl">
            {/* 3D Book Cover Graphic */}
            <div className="w-7 h-10 sm:w-8 sm:h-11 rounded bg-gradient-to-b from-[#1b2a4a] to-[#0d162a] border border-amber-300/40 p-1 flex flex-col justify-between shadow-md shrink-0 relative overflow-hidden">
              <div className="text-[5px] sm:text-[5.5px] font-serif font-black text-amber-200 tracking-tighter leading-tight text-center">THE GREAT<br />GATSBY</div>
              <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border border-amber-300/50 mx-auto flex items-center justify-center">
                <div className="w-1 h-1 bg-amber-400/60 rounded-full" />
              </div>
              <div className="text-[4px] font-sans font-bold text-slate-400 text-center">F.S.F.</div>
            </div>

            <div className="flex flex-col">
              <span className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-200 transition-colors">
                The Great Gatsby
              </span>
              <span className="text-[9.5px] text-slate-500 dark:text-slate-300 font-medium">
                F. Scott Fitzgerald
              </span>
              <div className="mt-0.5">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-400/30 text-[8px] font-bold text-emerald-700 dark:text-emerald-300">
                  <span className="w-1 h-1 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                  Available
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= 2. FLOATING CARD: "Scan Book" (Top-Right Tier with Safe Headroom) ================= */}
        <div
          onClick={onOpenScan}
          role="button"
          tabIndex={0}
          className="absolute top-1 sm:top-2 lg:top-3 right-[0%] sm:right-[2%] lg:right-[4%] z-30 cursor-pointer transform hover:-translate-y-1 hover:scale-105 transition-all duration-300 group"
        >
          <div className="flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl bg-white/95 dark:bg-[#09112a]/95 border border-slate-200 dark:border-blue-400/40 hover:border-cyan-400 dark:hover:border-cyan-300 shadow-lg dark:shadow-[0_0_20px_rgba(96,165,250,0.25)] hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(56,189,248,0.45)] backdrop-blur-xl">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-50 dark:bg-gradient-to-br dark:from-blue-500/30 dark:to-cyan-500/20 border border-blue-200 dark:border-cyan-400/40 flex items-center justify-center text-blue-600 dark:text-cyan-300 group-hover:scale-110 transition-transform">
              <ScanLine size={14} />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-cyan-200 transition-colors">
                Scan Book
              </span>
              <span className="text-[9.5px] text-slate-500 dark:text-slate-300 font-medium">
                Quick &amp; Easy
              </span>
            </div>
            <ChevronRight size={13} className="text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all ml-0.5" />
          </div>
        </div>

        {/* ================= 3. FLOATING CARD: "Member John Doe" (Mid-Left Tier - Clean Clearance) ================= */}
        <div
          onClick={onOpenMember}
          role="button"
          tabIndex={0}
          className="absolute top-[60%] -translate-y-1/2 -left-3 sm:-left-6 lg:-left-8 xl:-left-10 z-30 cursor-pointer transform hover:-translate-y-[55%] hover:scale-105 transition-all duration-300 group"
        >
          <div className="flex items-center gap-2 sm:gap-2.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-2xl bg-white/95 dark:bg-[#09112a]/95 border border-slate-200 dark:border-blue-400/40 hover:border-cyan-400 dark:hover:border-cyan-300 shadow-lg dark:shadow-[0_0_20px_rgba(56,189,248,0.25)] hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(56,189,248,0.45)] backdrop-blur-xl">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-50 dark:bg-blue-600/30 border border-blue-200 dark:border-blue-400/40 flex items-center justify-center text-blue-600 dark:text-cyan-300 group-hover:scale-110 transition-transform">
              <Users size={14} />
            </div>
            <div className="flex flex-col">
              <span className="text-[8.5px] font-semibold text-blue-600 dark:text-cyan-300 uppercase tracking-wider">
                Member
              </span>
              <span className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-cyan-200 transition-colors">
                John Doe
              </span>
              <div className="mt-0.5">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-400/30 text-[7.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  <span className="w-1 h-1 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  Active
                </span>
              </div>
            </div>
            <ChevronRight size={13} className="text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all ml-0.5" />
          </div>
        </div>

        {/* ================= 4. FLOATING CARD: "AI Insights" (Mid-Right Tier - Clean Clearance) ================= */}
        <div
          onClick={onOpenInsights}
          role="button"
          tabIndex={0}
          className="absolute top-[60%] -translate-y-1/2 -right-3 sm:-right-6 lg:-right-8 xl:-right-10 z-30 cursor-pointer transform hover:-translate-y-[55%] hover:scale-105 transition-all duration-300 group"
        >
          <div className="flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl bg-white/95 dark:bg-[#0e0f2b]/95 border border-slate-200 dark:border-purple-400/40 hover:border-purple-400 dark:hover:border-purple-300 shadow-lg dark:shadow-[0_0_20px_rgba(192,132,252,0.25)] hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(192,132,252,0.45)] backdrop-blur-xl">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-purple-50 dark:bg-gradient-to-br dark:from-purple-500/30 dark:to-fuchsia-500/20 border border-purple-200 dark:border-purple-400/40 flex items-center justify-center text-purple-600 dark:text-purple-300 group-hover:scale-110 transition-transform">
              <Brain size={14} />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-200 transition-colors">
                AI Insights
              </span>
              <span className="text-[9.5px] text-slate-500 dark:text-slate-300 font-medium">
                Better Decisions
              </span>
            </div>
            <ChevronRight size={13} className="text-slate-400 group-hover:text-purple-600 dark:group-hover:text-purple-300 group-hover:translate-x-0.5 transition-all ml-0.5" />
          </div>
        </div>



        {/* ================= 6. CENTRAL LAPTOP WITH "LIBRARY OS" DASHBOARD (Dual Theme: Light & Dark Compatible) ================= */}
        <div className="relative z-10 w-[240px] sm:w-[275px] lg:w-[295px] xl:w-[325px] transform hover:scale-[1.01] transition-transform duration-300">

          {/* Laptop Screen Bezel */}
          <div className="rounded-t-2xl bg-slate-200 dark:bg-[#090e1d] border-[3px] border-slate-300 dark:border-[#1e293b] p-2 sm:p-2.5 shadow-xl dark:shadow-2xl shadow-slate-400/20 dark:shadow-black/80 transition-colors duration-200">
            {/* Top Bezel Webcam */}
            <div className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-700 mx-auto mb-1" />

            {/* Screen Inner Display */}
            <div className="rounded-lg bg-white dark:bg-[#0b1022] border border-slate-200 dark:border-white/10 p-2 sm:p-2.5 overflow-hidden text-left font-sans shadow-inner transition-colors duration-200">

              {/* Dashboard Header Bar */}
              <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-md bg-gradient-to-br from-purple-500 to-cyan-400 flex items-center justify-center text-white">
                    <BookOpen size={9} />
                  </div>
                  <span className="text-[9.5px] sm:text-[10.5px] font-black text-slate-900 dark:text-white tracking-tight">
                    Library OS
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="h-3 px-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[7px] text-slate-500 dark:text-slate-400 flex items-center">
                    Search catalog...
                  </div>
                  <div className="w-3 h-3 rounded-full bg-purple-100 dark:bg-purple-500/30 border border-purple-300 dark:border-purple-400 flex items-center justify-center text-[6.5px] text-purple-700 dark:text-purple-200 font-bold">
                    3
                  </div>
                </div>
              </div>

              {/* 3 Top Stat Cards */}
              <div className="grid grid-cols-3 gap-1 mb-1.5">
                <div className="rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-1 text-center">
                  <div className="text-[6.5px] text-slate-500 dark:text-slate-400 font-medium">Total Books</div>
                  <div className="text-[9.5px] sm:text-[10.5px] font-black text-slate-900 dark:text-white">12,480</div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-1 text-center">
                  <div className="text-[6.5px] text-slate-500 dark:text-slate-400 font-medium">Active Members</div>
                  <div className="text-[9.5px] sm:text-[10.5px] font-black text-cyan-600 dark:text-cyan-300">3,256</div>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-1 text-center">
                  <div className="text-[6.5px] text-slate-500 dark:text-slate-400 font-medium">Issued Today</div>
                  <div className="text-[9.5px] sm:text-[10.5px] font-black text-purple-600 dark:text-purple-300">142</div>
                </div>
              </div>

              {/* Bottom Split: Recent Activity & Usage Chart */}
              <div className="grid grid-cols-2 gap-1">
                {/* Recent Activity */}
                <div className="rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-1.5">
                  <div className="text-[7px] font-bold text-slate-800 dark:text-slate-300 mb-0.5 flex items-center justify-between">
                    <span>Recent Activity</span>
                    <span className="text-[6px] text-cyan-600 dark:text-cyan-400 font-bold">Live</span>
                  </div>
                  <div className="space-y-0.5 text-[6px]">
                    <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="truncate">Mathematics for AI</span>
                      <span className="text-slate-400 dark:text-slate-500 shrink-0">2m</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="truncate">Rahul Sharma (Return)</span>
                      <span className="text-slate-400 dark:text-slate-500 shrink-0">5m</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="truncate">Clean Code (Issue)</span>
                      <span className="text-slate-400 dark:text-slate-500 shrink-0">12m</span>
                    </div>
                  </div>
                </div>

                {/* Library Usage Bar Chart */}
                <div className="rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-1.5 flex flex-col justify-between">
                  <div className="text-[7px] font-bold text-slate-800 dark:text-slate-300">Library Usage</div>
                  <div className="h-5 sm:h-6 flex items-end justify-between gap-1 px-0.5">
                    {[35, 60, 45, 90, 75, 100, 65].map((val, i) => (
                      <div
                        key={i}
                        className="w-full rounded-t bg-gradient-to-t from-purple-600 to-cyan-400"
                        style={{ height: `${val}%` }}
                      />
                    ))}
                  </div>
                  <div className="text-[5.5px] text-slate-500 dark:text-slate-400 flex justify-between">
                    <span>Mon</span>
                    <span>Wed</span>
                    <span>Sun</span>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Laptop Bottom Keyboard Base */}
          <div className="h-2 sm:h-2.5 rounded-b-xl bg-gradient-to-b from-slate-200 to-slate-300 dark:from-[#1e293b] dark:to-[#0f172a] border-t border-slate-300 dark:border-slate-700/50 shadow-md dark:shadow-xl relative transition-colors duration-200">
            <div className="w-12 sm:w-14 h-0.5 rounded-full bg-slate-400 dark:bg-slate-600 mx-auto mt-0.5" />
          </div>

        </div>

      </div>

    </div>
  );
}

