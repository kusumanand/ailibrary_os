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
    <div className="relative w-full max-w-[560px] lg:max-w-none mx-auto select-none py-2 sm:py-0">

      {/* Ambient Core Radial Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] sm:w-[85%] h-[80%] sm:h-[75%] bg-gradient-to-tr from-purple-600/20 via-cyan-500/15 to-blue-600/20 rounded-full blur-[60px] sm:blur-[80px] pointer-events-none -z-10" />

      {/* Main Relative Container for Laptop and Floating Cards */}
      <div className="relative w-full h-[320px] sm:h-[380px] lg:h-[420px] flex items-center justify-center">

        {/* ================= SVG Glowing Circuit Lines (Visible on sm+ screens) ================= */}
        <svg
          className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none z-10 opacity-75 overflow-visible"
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
          <path d="M 140 45 Q 200 95, 230 140" fill="none" stroke="url(#synapseGlowGrad)" strokeWidth="1.5" strokeDasharray="3 3" filter="url(#nodeGlow)" />
          <path d="M 460 45 Q 400 95, 370 140" fill="none" stroke="url(#synapseGlowGrad)" strokeWidth="1.5" strokeDasharray="3 3" filter="url(#nodeGlow)" />
          <path d="M 140 315 Q 200 265, 230 220" fill="none" stroke="url(#synapseGlowGrad)" strokeWidth="1.5" strokeDasharray="3 3" filter="url(#nodeGlow)" />
          <path d="M 460 315 Q 400 265, 370 220" fill="none" stroke="url(#synapseGlowGrad)" strokeWidth="1.5" strokeDasharray="3 3" filter="url(#nodeGlow)" />

          {/* Pulsing Synaptic Nodes at Card Connections */}
          <circle cx="140" cy="45" r="3" fill="#38bdf8" filter="url(#nodeGlow)" className="animate-ping" style={{ animationDuration: '3s' }} />
          <circle cx="460" cy="45" r="3" fill="#60a5fa" filter="url(#nodeGlow)" className="animate-ping" style={{ animationDuration: '2.5s' }} />
          <circle cx="140" cy="315" r="3" fill="#38bdf8" filter="url(#nodeGlow)" className="animate-ping" style={{ animationDuration: '4s' }} />
          <circle cx="460" cy="315" r="3" fill="#c084fc" filter="url(#nodeGlow)" className="animate-ping" style={{ animationDuration: '3.5s' }} />
        </svg>

        {/* ================= 1. FLOATING CARD: "The Great Gatsby" (Top-Left Tier) ================= */}
        <div
          onClick={onOpenBook}
          role="button"
          tabIndex={0}
          className="absolute top-0 sm:top-2 lg:top-3 left-0 sm:left-1 lg:left-2 z-30 cursor-pointer transform hover:-translate-y-1 hover:scale-105 active:scale-95 transition-all duration-300 group max-w-[135px] sm:max-w-none"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl bg-white/95 dark:bg-[#09112a]/95 border border-slate-200 dark:border-amber-400/40 hover:border-amber-400 dark:hover:border-amber-300 shadow-md sm:shadow-lg dark:shadow-[0_0_20px_rgba(245,158,11,0.25)] hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(245,158,11,0.45)] backdrop-blur-xl">
            {/* 3D Book Cover Graphic */}
            <div className="w-5 h-8 sm:w-8 sm:h-11 rounded bg-gradient-to-b from-[#1b2a4a] to-[#0d162a] border border-amber-300/40 p-0.5 sm:p-1 flex flex-col justify-between shadow-xs sm:shadow-md shrink-0 relative overflow-hidden group-hover:scale-105 transition-transform">
              <div className="text-[4px] sm:text-[5.5px] font-serif font-black text-amber-200 tracking-tighter leading-tight text-center">THE<br />GATSBY</div>
              <div className="w-1.5 h-1.5 sm:w-2.5 sm:h-2.5 rounded-full border border-amber-300/50 mx-auto flex items-center justify-center">
                <div className="w-0.5 h-0.5 sm:w-1 sm:h-1 bg-amber-400/80 rounded-full shadow-[0_0_4px_rgba(251,191,36,0.8)]" />
              </div>
              <div className="text-[3.5px] sm:text-[4px] font-sans font-bold text-slate-400 text-center">FSF</div>
            </div>

            <div className="flex flex-col text-left min-w-0">
              <span className="text-[7px] sm:text-[8.5px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
                Catalogue
              </span>
              <span className="text-[9.5px] sm:text-xs font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-200 transition-colors truncate">
                The Great Gatsby
              </span>
              <div className="mt-0.5">
                <span className="inline-flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-0.2 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-400/30 text-[6.5px] sm:text-[7.5px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                  <span className="w-1 h-1 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                  Available
                </span>
              </div>
            </div>
            <ChevronRight size={12} className="hidden sm:block text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all ml-0.5 shrink-0" />
          </div>
        </div>

        {/* ================= 2. FLOATING CARD: "Scan Book" (Top-Right Tier) ================= */}
        <div
          onClick={onOpenScan}
          role="button"
          tabIndex={0}
          className="absolute top-0 sm:top-2 lg:top-3 right-0 sm:right-1 lg:right-2 z-30 cursor-pointer transform hover:-translate-y-1 hover:scale-105 active:scale-95 transition-all duration-300 group max-w-[130px] sm:max-w-none"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl bg-white/95 dark:bg-[#09112a]/95 border border-slate-200 dark:border-cyan-400/40 hover:border-cyan-400 dark:hover:border-cyan-300 shadow-md sm:shadow-lg dark:shadow-[0_0_20px_rgba(56,189,248,0.25)] hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(56,189,248,0.45)] backdrop-blur-xl">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 dark:from-cyan-500/30 dark:to-blue-600/40 border border-cyan-400/50 dark:border-cyan-400/60 shadow-[0_0_10px_rgba(6,182,212,0.35)] flex items-center justify-center text-cyan-600 dark:text-cyan-300 group-hover:scale-110 transition-transform shrink-0">
              <ScanLine size={14} className="sm:hidden" strokeWidth={2.5} />
              <ScanLine size={17} className="hidden sm:block" strokeWidth={2.5} />
            </div>
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[7px] sm:text-[8.5px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">
                Scanner
              </span>
              <span className="text-[9.5px] sm:text-xs font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-200 transition-colors truncate">
                Scan Book
              </span>
              <div className="mt-0.5">
                <span className="inline-flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-0.2 rounded-full bg-cyan-500/15 dark:bg-cyan-500/20 border border-cyan-400/30 text-[6.5px] sm:text-[7.5px] font-bold text-cyan-700 dark:text-cyan-300 whitespace-nowrap">
                  <span className="w-1 h-1 rounded-full bg-cyan-500 dark:bg-cyan-400 animate-pulse" />
                  0.4s
                </span>
              </div>
            </div>
            <ChevronRight size={12} className="hidden sm:block text-slate-400 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all ml-0.5 shrink-0" />
          </div>
        </div>

        {/* ================= 3. FLOATING CARD: "Member John Doe" (Bottom-Left Tier) ================= */}
        <div
          onClick={onOpenMember}
          role="button"
          tabIndex={0}
          className="absolute bottom-2 sm:bottom-6 lg:bottom-7 left-0 sm:left-1 lg:left-2 z-30 cursor-pointer transform hover:-translate-y-1 hover:scale-105 active:scale-95 transition-all duration-300 group max-w-[130px] sm:max-w-none"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl bg-white/95 dark:bg-[#09112a]/95 border border-slate-200 dark:border-blue-400/40 hover:border-blue-400 dark:hover:border-blue-300 shadow-md sm:shadow-lg dark:shadow-[0_0_20px_rgba(59,130,246,0.25)] hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(59,130,246,0.45)] backdrop-blur-xl">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-blue-500/20 to-indigo-600/30 dark:from-blue-500/30 dark:to-indigo-600/40 border border-blue-400/50 dark:border-blue-400/60 shadow-[0_0_10px_rgba(59,130,246,0.35)] flex items-center justify-center text-blue-600 dark:text-blue-300 group-hover:scale-110 transition-transform shrink-0">
              <Users size={14} className="sm:hidden" strokeWidth={2.5} />
              <Users size={17} className="hidden sm:block" strokeWidth={2.5} />
            </div>
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[7px] sm:text-[8.5px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                Member
              </span>
              <span className="text-[9.5px] sm:text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-200 transition-colors truncate">
                John Doe
              </span>
              <div className="mt-0.5">
                <span className="inline-flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-0.2 rounded-full bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-400/30 text-[6.5px] sm:text-[7.5px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                  <span className="w-1 h-1 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  Active
                </span>
              </div>
            </div>
            <ChevronRight size={12} className="hidden sm:block text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-300 group-hover:translate-x-0.5 transition-all ml-0.5 shrink-0" />
          </div>
        </div>

        {/* ================= 4. FLOATING CARD: "AI Insights" (Bottom-Right Tier) ================= */}
        <div
          onClick={onOpenInsights}
          role="button"
          tabIndex={0}
          className="absolute bottom-2 sm:bottom-6 lg:bottom-7 right-0 sm:right-1 lg:right-2 z-30 cursor-pointer transform hover:-translate-y-1 hover:scale-105 active:scale-95 transition-all duration-300 group max-w-[130px] sm:max-w-none"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl sm:rounded-2xl bg-white/95 dark:bg-[#09112a]/95 border border-slate-200 dark:border-purple-400/40 hover:border-purple-400 dark:hover:border-purple-300 shadow-md sm:shadow-lg dark:shadow-[0_0_20px_rgba(168,85,247,0.25)] hover:shadow-xl dark:hover:shadow-[0_0_30px_rgba(168,85,247,0.45)] backdrop-blur-xl">
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-br from-purple-500/20 to-fuchsia-600/30 dark:from-purple-500/30 dark:to-fuchsia-500/40 border border-purple-400/50 dark:border-purple-400/60 shadow-[0_0_10px_rgba(168,85,247,0.35)] flex items-center justify-center text-purple-600 dark:text-purple-300 group-hover:scale-110 transition-transform shrink-0">
              <Brain size={14} className="sm:hidden" strokeWidth={2.5} />
              <Brain size={17} className="hidden sm:block" strokeWidth={2.5} />
            </div>
            <div className="flex flex-col text-left min-w-0">
              <span className="text-[7px] sm:text-[8.5px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                AI Engine
              </span>
              <span className="text-[9.5px] sm:text-xs font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-200 transition-colors truncate">
                AI Insights
              </span>
              <div className="mt-0.5">
                <span className="inline-flex items-center gap-0.5 sm:gap-1 px-1 sm:px-1.5 py-0.2 rounded-full bg-purple-500/15 dark:bg-purple-500/20 border border-purple-400/30 text-[6.5px] sm:text-[7.5px] font-bold text-purple-700 dark:text-purple-300 whitespace-nowrap">
                  <span className="w-1 h-1 rounded-full bg-purple-500 dark:bg-purple-400 animate-pulse" />
                  98.4%
                </span>
              </div>
            </div>
            <ChevronRight size={12} className="hidden sm:block text-slate-400 group-hover:text-purple-600 dark:group-hover:text-purple-300 group-hover:translate-x-0.5 transition-all ml-0.5 shrink-0" />
          </div>
        </div>

        {/* ================= 6. CENTRAL LAPTOP WITH "LIBRARY OS" DASHBOARD ================= */}
        <div className="relative z-10 w-[180px] xs:w-[200px] sm:w-[245px] lg:w-[265px] xl:w-[285px] transform hover:scale-[1.01] transition-transform duration-300">

          {/* Laptop Screen Bezel */}
          <div className="rounded-t-xl sm:rounded-t-2xl bg-slate-200 dark:bg-[#090e1d] border-[2px] sm:border-[3px] border-slate-300 dark:border-[#1e293b] p-1.5 sm:p-2.5 shadow-xl dark:shadow-2xl shadow-slate-400/20 dark:shadow-black/80 transition-colors duration-200">
            {/* Top Bezel Webcam */}
            <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-slate-400 dark:bg-slate-700 mx-auto mb-0.5 sm:mb-1" />

            {/* Screen Inner Display */}
            <div className="rounded-md sm:rounded-lg bg-white dark:bg-[#0b1022] border border-slate-200 dark:border-white/10 p-1.5 sm:p-2.5 overflow-hidden text-left font-sans shadow-inner transition-colors duration-200">

              {/* Dashboard Header Bar */}
              <div className="flex items-center justify-between pb-1 sm:pb-1.5 mb-1 sm:mb-1.5 border-b border-slate-200 dark:border-white/10">
                <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                  <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-md bg-gradient-to-br from-purple-500 to-cyan-400 flex items-center justify-center text-white shrink-0">
                    <BookOpen size={8} />
                  </div>
                  <span className="text-[8.5px] sm:text-[10.5px] font-black text-slate-900 dark:text-white tracking-tight truncate">
                    LIBRARICORE
                  </span>
                </div>
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <div className="hidden xs:flex h-2.5 sm:h-3 px-1 sm:px-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-[6px] sm:text-[7px] text-slate-500 dark:text-slate-400 items-center">
                    Search...
                  </div>
                  <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-purple-100 dark:bg-purple-500/30 border border-purple-300 dark:border-purple-400 flex items-center justify-center text-[5.5px] sm:text-[6.5px] text-purple-700 dark:text-purple-200 font-bold">
                    3
                  </div>
                </div>
              </div>

              {/* 3 Top Stat Cards */}
              <div className="grid grid-cols-3 gap-0.5 sm:gap-1 mb-1 sm:mb-1.5">
                <div className="rounded sm:rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-0.5 sm:p-1 text-center">
                  <div className="text-[5.5px] sm:text-[6.5px] text-slate-500 dark:text-slate-400 font-medium truncate">Books</div>
                  <div className="text-[8px] sm:text-[10.5px] font-black text-slate-900 dark:text-white">12.4k</div>
                </div>
                <div className="rounded sm:rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-0.5 sm:p-1 text-center">
                  <div className="text-[5.5px] sm:text-[6.5px] text-slate-500 dark:text-slate-400 font-medium truncate">Members</div>
                  <div className="text-[8px] sm:text-[10.5px] font-black text-cyan-600 dark:text-cyan-300">3.2k</div>
                </div>
                <div className="rounded sm:rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-0.5 sm:p-1 text-center">
                  <div className="text-[5.5px] sm:text-[6.5px] text-slate-500 dark:text-slate-400 font-medium truncate">Issued</div>
                  <div className="text-[8px] sm:text-[10.5px] font-black text-purple-600 dark:text-purple-300">142</div>
                </div>
              </div>

              {/* Bottom Split: Recent Activity & Usage Chart */}
              <div className="grid grid-cols-2 gap-0.5 sm:gap-1">
                {/* Recent Activity */}
                <div className="rounded sm:rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-1 sm:p-1.5">
                  <div className="text-[6px] sm:text-[7px] font-bold text-slate-800 dark:text-slate-300 mb-0.5 flex items-center justify-between">
                    <span>Recent</span>
                    <span className="text-[5px] sm:text-[6px] text-cyan-600 dark:text-cyan-400 font-bold">Live</span>
                  </div>
                  <div className="space-y-0.5 text-[5px] sm:text-[6px]">
                    <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="truncate">Math for AI</span>
                      <span className="text-slate-400 dark:text-slate-500 shrink-0 ml-0.5">2m</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="truncate">Rahul S.</span>
                      <span className="text-slate-400 dark:text-slate-500 shrink-0 ml-0.5">5m</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                      <span className="truncate">Clean Code</span>
                      <span className="text-slate-400 dark:text-slate-500 shrink-0 ml-0.5">12m</span>
                    </div>
                  </div>
                </div>

                {/* Library Usage Bar Chart */}
                <div className="rounded sm:rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-1 sm:p-1.5 flex flex-col justify-between">
                  <div className="text-[6px] sm:text-[7px] font-bold text-slate-800 dark:text-slate-300">Usage</div>
                  <div className="h-4 sm:h-6 flex items-end justify-between gap-0.5 sm:gap-1 px-0.5">
                    {[35, 60, 45, 90, 75, 100, 65].map((val, i) => (
                      <div
                        key={i}
                        className="w-full rounded-t bg-gradient-to-t from-purple-600 to-cyan-400"
                        style={{ height: `${val}%` }}
                      />
                    ))}
                  </div>
                  <div className="text-[4.5px] sm:text-[5.5px] text-slate-500 dark:text-slate-400 flex justify-between">
                    <span>M</span>
                    <span>W</span>
                    <span>S</span>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* Laptop Bottom Keyboard Base */}
          <div className="h-1.5 sm:h-2.5 rounded-b-lg sm:rounded-b-xl bg-gradient-to-b from-slate-200 to-slate-300 dark:from-[#1e293b] dark:to-[#0f172a] border-t border-slate-300 dark:border-slate-700/50 shadow-md dark:shadow-xl relative transition-colors duration-200">
            <div className="w-8 sm:w-14 h-0.5 rounded-full bg-slate-400 dark:bg-slate-600 mx-auto mt-0.5" />
          </div>

        </div>

      </div>

    </div>
  );
}

