'use client';

import { useState } from 'react';
import {
  Star, ChevronLeft, ChevronRight, Check, Sparkles, Zap
} from 'lucide-react';
import Link from 'next/link';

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
    rating: 5,
    metrics: 'Over 12,000 active students onboarded in 2 days'
  }
];

const pricingPlans = [
  {
    id: 'basic',
    name: 'Basic',
    subtitle: 'For single branches & community libraries',
    monthlyPrice: 29,
    annualPrice: 24,
    popular: false,
    features: [
      'Single branch & up to 2,500 active members',
      'Instant ISBN metadata auto-fill & Dewey classification',
      'Barcode & QR self-checkout circulation',
      'Public OPAC search portal & digital cards',
      'Automated overdue SMS/WhatsApp notifications',
      'Standard book inventory & fine tracking',
    ],
    buttonText: 'Start Basic Trial',
  },
  {
    id: 'standard',
    name: 'Standard',
    subtitle: 'For modern colleges & institutions',
    monthlyPrice: 79,
    annualPrice: 64,
    popular: true,
    badge: 'Most Popular',
    features: [
      'Up to 5 connected institutional branches',
      'AI Knowledge Engine & semantic book recommendations',
      'UHF RFID shelf telemetry & misplacement alerts',
      '1-Second self-service Kiosk Mode with batch scans',
      '6-Tier Role-Based Access Control (RBAC) & audit logs',
      'Automated waitlist reservations & drop-box clearing',
    ],
    buttonText: 'Get Standard Access',
  },
  {
    id: 'premium',
    name: 'Premium',
    subtitle: 'For university networks & research archives',
    monthlyPrice: 199,
    annualPrice: 159,
    popular: false,
    features: [
      'Unlimited multi-tenant branches & global mesh sync',
      'Predictive AI procurement & automated ERP purchase orders',
      '3D shelf bay mapping & smart anti-theft gate integrations',
      'Real-time circulation velocity & dead-stock analytics',
      'Full REST API, Webhooks & SIS/LMS integrations',
      'Dedicated tenant database isolation & 24/7 priority SLA',
    ],
    buttonText: 'Start Premium Trial',
  },
];

export default function PricingAndTestimonials() {
  const [testiIndex, setTestiIndex] = useState(0);
  const [isAnnual, setIsAnnual] = useState(true);

  const nextTesti = () => setTestiIndex((prev) => (prev + 1) % testimonials.length);
  const prevTesti = () => setTestiIndex((prev) => (prev === 0 ? testimonials.length - 1 : prev - 1));

  const currentTesti = testimonials[testiIndex];

  return (
    <section id="pricing" className="relative z-10 py-24 sm:py-28 px-4 sm:px-6 lg:px-8 bg-transparent overflow-hidden transition-colors duration-200">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-indigo-500/10 dark:bg-indigo-600/10 rounded-full blur-[160px] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-20">

        {/* ================= TOP ROW: WHAT LIBRARIES ARE SAYING ================= */}
        <div>
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
                <Sparkles size={13} /> Testimonials
              </div>
              <h3 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.2]">
                What Libraries <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Are Saying.</span>
              </h3>
            </div>

            {/* Slider controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={prevTesti}
                aria-label="Previous Testimonial"
                className="w-10 h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/90 text-slate-700 dark:text-white flex items-center justify-center hover:border-purple-400 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors cursor-pointer shadow-sm"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={nextTesti}
                aria-label="Next Testimonial"
                className="w-10 h-10 rounded-xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/90 text-slate-700 dark:text-white flex items-center justify-center hover:border-purple-400 hover:text-purple-600 dark:hover:text-cyan-400 transition-colors cursor-pointer shadow-sm"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Testimonial Banner with High Contrast Aesthetic */}
          <div className="relative rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 p-8 sm:p-12 overflow-hidden shadow-xl shadow-purple-500/5 dark:shadow-2xl">
            <div className="relative z-10 max-w-3xl">
              <div className="flex gap-1 text-amber-500 dark:text-amber-400 mb-4">
                {Array.from({ length: currentTesti.rating }).map((_, i) => (
                  <Star key={i} size={16} fill="currentColor" />
                ))}
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-serif font-bold text-slate-900 dark:text-white leading-tight tracking-tight mb-6">
                {currentTesti.quote}
              </h2>

              <div className="flex items-center justify-between flex-wrap gap-4 pt-4 border-t border-slate-200 dark:border-white/10">
                <div>
                  <h5 className="text-sm font-black text-purple-700 dark:text-cyan-300">{currentTesti.author}</h5>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">{currentTesti.role}</p>
                </div>
                <div className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-400 text-xs font-bold font-mono">
                  {currentTesti.metrics}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= BOTTOM ROW: TRANSPARENT PRICING ================= */}
        <div>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
              <Zap size={13} /> Transparent Pricing
            </div>
            <h3 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
              Simple, Transparent <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Pricing.</span>
            </h3>
            <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal">
              Pick the right tier for your single library or multi-campus university network.
            </p>

            {/* Monthly / Annual Toggle */}
            <div className="mt-6 inline-flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-[#080d1e] border border-slate-200 dark:border-white/10 shadow-xs">
              <button
                onClick={() => setIsAnnual(false)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${!isAnnual ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setIsAnnual(true)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${isAnnual ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                Annual <span className="text-[10px] text-purple-900 dark:text-cyan-300 bg-purple-100 dark:bg-cyan-950/80 px-1.5 py-0.5 rounded-full border border-purple-200 dark:border-cyan-400/40 font-bold font-mono">Save 20%</span>
              </button>
            </div>
          </div>

          {/* 3 Pricing Tier Cards */}
          <div className="grid md:grid-cols-3 gap-8 items-stretch">
            {pricingPlans.map((plan) => {
              const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;
              return (
                <div
                  key={plan.id}
                  className={`relative rounded-3xl border p-8 flex flex-col justify-between transition-all duration-300 ${plan.popular
                      ? 'border-purple-500 dark:border-cyan-400 bg-white dark:bg-[#111a35] shadow-2xl shadow-purple-500/15 dark:shadow-cyan-500/20 md:-translate-y-2 ring-1 ring-purple-500/30 dark:ring-cyan-400/30'
                      : 'border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 hover:border-purple-400/50 dark:hover:border-cyan-400/50 shadow-xl shadow-purple-500/5 dark:shadow-none'
                    }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 px-4 py-1 text-[10px] font-black tracking-wider text-white uppercase shadow-md font-mono">
                      {plan.badge}
                    </div>
                  )}

                  <div>
                    <h4 className="text-xl font-black text-slate-900 dark:text-white">{plan.name}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 min-h-[32px] font-medium">{plan.subtitle}</p>

                    <div className="mt-6 flex items-baseline gap-1">
                      <span className="text-4xl font-black text-slate-900 dark:text-white tracking-tight font-mono">₹{price}</span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/month</span>
                    </div>

                    <ul className="my-6 space-y-3 pt-6 border-t border-slate-200 dark:border-white/10">
                      {plan.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                          <Check size={14} className="text-purple-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/signup"
                    className={`mt-6 block w-full rounded-xl py-3.5 text-center text-xs font-black uppercase tracking-wider transition-all ${plan.popular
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

