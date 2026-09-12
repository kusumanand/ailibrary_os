'use client';

import { useState } from 'react';
import {
  Star, ChevronLeft, ChevronRight, Check, X, Sparkles, Zap
} from 'lucide-react';
import Link from 'next/link';
import { PLANS_LIST } from '../../config/plans';

const testimonials = [
  {
    quote: '“WE DIDN\'T JUST DIGITIZE OUR LIBRARY. WE MADE IT INTELLIGENT.”',
    author: 'Dr. Meena Sharma',
    role: 'Library Director, Modern Public Library',
    rating: 5,
    metrics: '65% reduction in book turnaround time'
  },
  {
    quote: '“THE MULTI-BRANCH SYNC & RFID KIOSK CUT CHECKOUT LINES TO ZERO.”',
    author: 'Marcus Vance, CIO',
    role: 'Metro Academic Library Network',
    rating: 5,
    metrics: '98% on-time return rate achieved'
  },
  {
    quote: '“THE PREDICTIVE AI PROCUREMENT SAVED US OVER ₹40,000 IN DEAD STOCK.”',
    author: 'Prof. Sarah Jenkins',
    role: 'Dean of Information Science, Oakridge',
    metrics: 'Over 12,000 active students onboarded in 2 days'
  }
];

export default function PricingAndTestimonials() {
  const [testiIndex, setTestiIndex] = useState(0);
  const [isAnnual, setIsAnnual] = useState(true);

  const nextTesti = () => setTestiIndex((prev) => (prev + 1) % testimonials.length);
  const prevTesti = () => setTestiIndex((prev) => (prev === 0 ? testimonials.length - 1 : prev - 1));

  const currentTesti = testimonials[testiIndex];

  return (
    <section id="pricing" className="relative z-10 py-16 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 bg-transparent overflow-hidden transition-colors duration-200">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[800px] h-[500px] bg-indigo-500/10 dark:bg-indigo-600/10 rounded-full blur-[160px] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-14 sm:space-y-20">

        {/* ================= TOP ROW: WHAT LIBRARIES ARE SAYING ================= */}
        <div>
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-3 sm:mb-4 shadow-sm backdrop-blur-md">
                <Sparkles size={13} /> Testimonials
              </div>
              <h3 className="text-xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.2]">
                What Libraries <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Are Saying.</span>
              </h3>
            </div>

            {/* Slider controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={prevTesti}
                aria-label="Previous Testimonial"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/90 text-slate-700 dark:text-white flex items-center justify-center hover:border-purple-400 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors cursor-pointer shadow-sm"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={nextTesti}
                aria-label="Next Testimonial"
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/90 text-slate-700 dark:text-white flex items-center justify-center hover:border-purple-400 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors cursor-pointer shadow-sm"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Testimonial Banner with High Contrast Aesthetic */}
          <div className="relative rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 p-5 sm:p-12 overflow-hidden shadow-xl shadow-purple-500/5 dark:shadow-2xl">
            <div className="relative z-10 max-w-3xl">
              <div className="flex gap-1 text-amber-500 dark:text-amber-400 mb-3 sm:mb-4">
                {Array.from({ length: currentTesti.rating }).map((_, i) => (
                  <Star key={i} size={15} fill="currentColor" />
                ))}
              </div>

              <h2 className="text-base sm:text-2xl lg:text-3xl font-serif font-bold text-slate-900 dark:text-white leading-snug sm:leading-tight tracking-tight mb-4 sm:mb-6">
                {currentTesti.quote}
              </h2>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 pt-4 border-t border-slate-200 dark:border-white/10">
                <div>
                  <h5 className="text-xs sm:text-sm font-black text-purple-700 dark:text-cyan-300">{currentTesti.author}</h5>
                  <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 font-medium">{currentTesti.role}</p>
                </div>
                <div className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400 text-[11px] sm:text-xs font-bold font-mono">
                  {currentTesti.metrics}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= BOTTOM ROW: TRANSPARENT PRICING ================= */}
        <div>
          <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
              <Zap size={13} /> Transparent Pricing
            </div>
            <h3 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
              Simple, Transparent <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Pricing.</span>
            </h3>
            <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal">
              Pick the right tier for your single library or multi-campus university network.
            </p>

            {/* Monthly / Annual Toggle */}
            <div className="mt-5 sm:mt-6 inline-flex items-center p-1 rounded-xl sm:rounded-2xl bg-slate-100 dark:bg-[#080d1e] border border-slate-200 dark:border-white/10 shadow-xs">
              <button
                onClick={() => setIsAnnual(false)}
                className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs font-extrabold transition-all cursor-pointer ${!isAnnual ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setIsAnnual(true)}
                className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg sm:rounded-xl text-xs font-extrabold transition-all cursor-pointer ${isAnnual ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Annual
              </button>
            </div>
          </div>

          {/* 3 Pricing Tier Cards */}
          <div className="grid md:grid-cols-3 gap-6 sm:gap-8 items-stretch">
            {PLANS_LIST.map((plan) => {
              const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl sm:rounded-3xl border p-5 sm:p-8 flex flex-col justify-between transition-all duration-300 ${plan.popular
                    ? 'border-purple-500 dark:border-cyan-400 bg-white dark:bg-[#111a35] shadow-2xl shadow-purple-500/15 dark:shadow-cyan-500/20 md:-translate-y-2 ring-1 ring-purple-500/30 dark:ring-cyan-400/30'
                    : 'border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 hover:border-purple-400/50 dark:hover:border-cyan-400/50 shadow-xl shadow-purple-500/5 dark:shadow-none'
                    }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 px-3.5 py-1 text-[9px] sm:text-[10px] font-black tracking-wider text-white uppercase shadow-md font-mono whitespace-nowrap">
                      {plan.badge}
                    </div>
                  )}

                  <div>
                    <h4 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">{plan.name}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 min-h-[28px] sm:min-h-[32px] font-medium leading-relaxed">{plan.description}</p>

                    <div className="mt-4 sm:mt-6 flex items-baseline gap-1">
                      <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight font-mono">₹{price}</span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{isAnnual ? '/year' : '/month'}</span>
                    </div>

                    <ul className="my-5 sm:my-6 space-y-2.5 sm:space-y-3 pt-5 sm:pt-6 border-t border-slate-200 dark:border-white/10">
                      {(plan.features || []).map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs">
                          {f.included ? (
                            <Check size={14} className="text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <X size={14} className="text-slate-400 dark:text-slate-600 shrink-0 mt-0.5" />
                          )}
                          <span className={f.included ? 'text-slate-700 dark:text-slate-300 font-medium' : 'text-slate-400 dark:text-slate-500 line-through'}>
                            {f.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/signup"
                    className={`mt-4 sm:mt-6 block w-full rounded-xl py-3 sm:py-3.5 text-center text-xs font-black uppercase tracking-wider transition-all ${plan.popular
                      ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:-translate-y-0.5 active:scale-[0.98]'
                      : 'bg-slate-100/90 hover:bg-slate-200 text-slate-800 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white border border-slate-200/80 dark:border-white/10'
                      }`}
                  >
                    {plan.buttonText}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </section>
  );
}

