'use client';

import { useState } from 'react';
import {
  BookOpen, Users, ChevronLeft, ChevronRight,
  ArrowRight, TrendingUp, Compass, Activity
} from 'lucide-react';
import Link from 'next/link';

export default function LibraryAtAGlance() {
  const [activeSlide, setActiveSlide] = useState(1);

  const nextSlide = () => setActiveSlide((prev) => (prev % 3) + 1);
  const prevSlide = () => setActiveSlide((prev) => (prev === 1 ? 3 : prev - 1));

  return (
    <section className="relative z-10 py-24 sm:py-28 px-4 sm:px-6 lg:px-8 bg-white/80 dark:bg-[#070b18]/70 backdrop-blur-xl overflow-hidden transition-colors duration-200 border-t border-b border-slate-200/80 dark:border-white/10">
      <div className="max-w-7xl mx-auto">
        {/* Section Header with Slide Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
              <Compass size={13} className="text-purple-600 dark:text-purple-400" />
              Module Showcase
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
              Your Library, <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">at a Glance.</span>
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-300 text-sm sm:text-base font-normal">
              Powerful modules for complete institutional control and transparent oversight.
            </p>
          </div>

          {/* Slider Pagination Controls */}
          <div className="flex items-center gap-4 self-start md:self-end">
            <div className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
              <span className="text-purple-600 dark:text-cyan-400 font-extrabold text-sm">0{activeSlide}</span> / 03
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={prevSlide}
                aria-label="Previous Slide"
                className="w-10 h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/90 text-slate-700 dark:text-white flex items-center justify-center hover:border-purple-400 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors shadow-sm cursor-pointer"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={nextSlide}
                aria-label="Next Slide"
                className="w-10 h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/90 text-slate-700 dark:text-white flex items-center justify-center hover:border-purple-400 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors shadow-sm cursor-pointer"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* 3 Showcase Grid Cards */}
        <div className="grid md:grid-cols-3 gap-8">
          
          {/* Card 01: KNOW EVERY BOOK */}
          <div className="group rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 p-6 sm:p-7 shadow-xl shadow-purple-500/5 dark:shadow-none hover:border-purple-400/60 dark:hover:border-cyan-400/60 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="text-xs font-black font-mono text-purple-600 dark:text-purple-400 tracking-wider uppercase mb-1">01</div>
              <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white tracking-tight mb-1">
                Know Every Book.
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 font-medium">
                Your entire collection, intelligently organized with real-time copy tracking.
              </p>

              {/* Mockup UI: Book Catalog Card */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-[#080d1e]/80 p-4 shadow-sm dark:shadow-inner mb-6 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <BookOpen size={12} className="text-purple-600 dark:text-purple-400" /> Book Registry
                  </span>
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    Available (4/5)
                  </span>
                </div>

                <div className="flex gap-3 items-center">
                  <div className="w-14 h-18 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-600 to-cyan-400 p-1 flex flex-col justify-end text-white shadow-md shrink-0">
                    <span className="text-[8px] font-black uppercase tracking-tight">Atomic Habits</span>
                  </div>
                  <div className="space-y-1">
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">Atomic Habits</h5>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">By James Clear &bull; 2018</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-mono">
                        Shelf A-10
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-700 dark:text-purple-300 font-mono font-semibold">
                        ISBN 978-073521
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-[10px]">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Total Borrows:</span>
                    <strong className="block text-slate-900 dark:text-white font-bold">142 times</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Condition:</span>
                    <strong className="block text-emerald-600 dark:text-emerald-400 font-bold">Pristine (98%)</strong>
                  </div>
                </div>
              </div>
            </div>

            <Link
              href="/login"
              className="inline-flex items-center justify-between w-full px-4 py-3 rounded-xl bg-slate-100/90 dark:bg-white/5 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-gradient-to-r hover:from-purple-600 hover:to-indigo-600 hover:text-white dark:hover:bg-gradient-to-r dark:hover:from-purple-600 dark:hover:to-cyan-500 dark:hover:text-white transition-all border border-slate-200/80 dark:border-white/10 shadow-xs group-hover:border-purple-400/50"
            >
              <span>Book Catalog</span>
              <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Card 02: KNOW EVERY MEMBER */}
          <div className="group rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 p-6 sm:p-7 shadow-xl shadow-purple-500/5 dark:shadow-none hover:border-purple-400/60 dark:hover:border-cyan-400/60 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="text-xs font-black font-mono text-purple-600 dark:text-cyan-400 tracking-wider uppercase mb-1">02</div>
              <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white tracking-tight mb-1">
                Know Every Member.
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 font-medium">
                Better engagement. Stronger community relationships and tailored reading recommendations.
              </p>

              {/* Mockup UI: Member Profile Card */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-[#080d1e]/80 p-4 shadow-sm dark:shadow-inner mb-6 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Users size={12} className="text-purple-600 dark:text-cyan-400" /> Member Identity
                  </span>
                  <span className="text-[10px] font-bold text-purple-700 dark:text-cyan-400 bg-purple-500/10 dark:bg-cyan-500/10 px-2 py-0.5 rounded-full border border-purple-500/20 dark:border-cyan-500/20">
                    Faculty Gold
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-500 via-purple-600 to-cyan-400 flex items-center justify-center text-white font-black text-sm shadow-md">
                    SJ
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 dark:text-white">Dr. Sarah Jenkins</h5>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">ID: LIB-MEM-8841 &bull; Active</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-center">
                  <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-transparent shadow-xs">
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">Issued</span>
                    <strong className="text-xs font-extrabold text-slate-900 dark:text-white font-mono">02</strong>
                  </div>
                  <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-transparent shadow-xs">
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">Overdue</span>
                    <strong className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">00</strong>
                  </div>
                  <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/80 dark:border-transparent shadow-xs">
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">Trust Score</span>
                    <strong className="text-xs font-extrabold text-purple-600 dark:text-cyan-400 font-mono">99.4%</strong>
                  </div>
                </div>
              </div>
            </div>

            <Link
              href="/login"
              className="inline-flex items-center justify-between w-full px-4 py-3 rounded-xl bg-slate-100/90 dark:bg-white/5 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-gradient-to-r hover:from-purple-600 hover:to-indigo-600 hover:text-white dark:hover:bg-gradient-to-r dark:hover:from-purple-600 dark:hover:to-cyan-500 dark:hover:text-white transition-all border border-slate-200/80 dark:border-white/10 shadow-xs group-hover:border-purple-400/50"
            >
              <span>Member Management</span>
              <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* Card 03: KNOW WHAT'S HAPPENING */}
          <div className="group rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 p-6 sm:p-7 shadow-xl shadow-purple-500/5 dark:shadow-none hover:border-purple-400/60 dark:hover:border-cyan-400/60 hover:shadow-2xl hover:shadow-purple-500/10 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="text-xs font-black font-mono text-cyan-700 dark:text-cyan-400 tracking-wider uppercase mb-1">03</div>
              <h3 className="text-xl font-serif font-bold text-slate-900 dark:text-white tracking-tight mb-1">
                Know What&apos;s Happening.
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 font-medium">
                Data-driven decisions for a stronger, higher-efficiency institutional library.
              </p>

              {/* Mockup UI: Real-time Analytics Card */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-[#080d1e]/80 p-4 shadow-sm dark:shadow-inner mb-6 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/10">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Activity size={12} className="text-cyan-600 dark:text-cyan-400" /> Real-time Telemetry
                  </span>
                  <span className="text-[10px] font-bold text-purple-700 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                    Live Stream
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-transparent shadow-xs">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Circulation</span>
                    <div className="text-base font-black text-slate-900 dark:text-white font-mono">12,462</div>
                    <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 mt-0.5">
                      <TrendingUp size={10} /> +18.4%
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-transparent shadow-xs">
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 block">New Members</span>
                    <div className="text-base font-black text-slate-900 dark:text-white font-mono">1,310</div>
                    <span className="text-[9px] font-bold text-cyan-600 dark:text-cyan-400 flex items-center gap-0.5 mt-0.5">
                      <TrendingUp size={10} /> +12.7%
                    </span>
                  </div>
                </div>

                {/* Progress Bar indicator */}
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200/80 dark:border-transparent flex items-center justify-between shadow-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full border-2 border-indigo-600 dark:border-cyan-400 border-t-purple-500 flex items-center justify-center font-bold text-[10px] text-purple-700 dark:text-cyan-300 font-mono">
                      94%
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-900 dark:text-white">Collection Utilization</div>
                      <div className="text-[9px] text-slate-500 dark:text-slate-400">Dead stock reduced to 6%</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Link
              href="/login"
              className="inline-flex items-center justify-between w-full px-4 py-3 rounded-xl bg-slate-100/90 dark:bg-white/5 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-gradient-to-r hover:from-purple-600 hover:to-indigo-600 hover:text-white dark:hover:bg-gradient-to-r dark:hover:from-purple-600 dark:hover:to-cyan-500 dark:hover:text-white transition-all border border-slate-200/80 dark:border-white/10 shadow-xs group-hover:border-purple-400/50"
            >
              <span>Analytics &amp; Reports</span>
              <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
}

