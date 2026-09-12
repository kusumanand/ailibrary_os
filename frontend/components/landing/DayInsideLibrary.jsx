'use client';

import { useState } from 'react';
import {
  ShoppingBag, BookOpen, Layers, Radio,
  ArrowRightLeft, RotateCcw, Sparkles, CheckCircle2,
  Database, Cpu
} from 'lucide-react';

const workflowSteps = [
  {
    step: 1,
    title: 'Acquisition',
    icon: ShoppingBag,
    summary: 'Automated Purchase Requisition & Vendor Ingestion',
    detail: 'AI predicts shortage of high-demand academic books and initiates digital purchase orders directly to registered ERP book suppliers.',
    badge: 'ERP Sync',
    resolvedTitle: 'Requisition Approved',
    resolvedDesc: 'PO #8841 generated automatically with institutional volume discount applied.',
    hardwareStatus: 'Supplier Confirmed',
    hardwareDesc: '120 physical volumes en route with ASN tracking numbers.'
  },
  {
    step: 2,
    title: 'Catalog',
    icon: BookOpen,
    summary: 'AI ISBN Metadata Extraction & Dewey Classification',
    detail: 'Scanning the ISBN automatically resolves MARC21/Dublin Core tags, cover images, summaries, and assigned Dewey Decimal call numbers in 0.2 seconds.',
    badge: '0-Error AutoFill',
    resolvedTitle: 'Metadata Resolved',
    resolvedDesc: 'System checks 0 error rate. 100% classification accuracy verified.',
    hardwareStatus: 'Barcode Generated',
    hardwareDesc: 'Dynamic QR & Code-128 labels generated for all physical copies.'
  },
  {
    step: 3,
    title: 'Shelf',
    icon: Layers,
    summary: 'Physical Shelf Allocation & 3D Bay Mapping',
    detail: 'The platform designates precise rack, shelf bay, and section coordinates to ensure fast book retrieval and optimal space distribution.',
    badge: '3D Mapping',
    resolvedTitle: 'Bay Allocation: Shelf A-10',
    resolvedDesc: 'Optimized walking route computed for librarian placement.',
    hardwareStatus: 'Smart Shelf Sensor',
    hardwareDesc: 'Sensor confirms physical volume placed in designated slot.'
  },
  {
    step: 4,
    title: 'RFID',
    icon: Radio,
    summary: 'Ultra-High Frequency RFID Encoding & Anti-Theft Guard',
    detail: 'RFID chip is instantly paired with the book unique copy ID. Anti-theft gate sensors activate real-time telemetry monitoring.',
    badge: 'UHF RFID Active',
    resolvedTitle: 'RFID Paired: #TAG-9921',
    resolvedDesc: 'Copy serialized to cloud database with anti-theft trigger armed.',
    hardwareStatus: 'Gate Telemetry Sync',
    hardwareDesc: 'Gate sensors calibrated for zero false positives.'
  },
  {
    step: 5,
    title: 'Borrow',
    icon: ArrowRightLeft,
    summary: '1-Second Kiosk / Mobile Self-Checkout',
    detail: 'Members scan their RFID card or digital QR pass and place a stack of up to 10 books on the smart desk. All checked out in 1 second.',
    badge: '1-Sec Checkout',
    resolvedTitle: 'Checkout Authorized',
    resolvedDesc: 'Due date set for 21 days with automated SMS/Email reminders scheduled.',
    hardwareStatus: 'Kiosk Tray Cleared',
    hardwareDesc: 'Member receipt sent instantly to WhatsApp and Member Portal.'
  },
  {
    step: 6,
    title: 'Return',
    icon: RotateCcw,
    summary: 'Smart Drop-Box Ingestion & Automatic Fine Clearance',
    detail: '24/7 intelligent book drop-box scans returns autonomously, clears member loan liability, and notifies queued waitlist reservations.',
    badge: '24/7 Smart Return',
    resolvedTitle: 'Return Reconciled',
    resolvedDesc: 'Zero fines accrued. Loan status closed and condition rated Pristine.',
    hardwareStatus: 'Waitlist Alerted',
    hardwareDesc: 'Next member on hold notified for 48-hour pickup window.'
  },
  {
    step: 7,
    title: 'AI Insight',
    icon: Sparkles,
    summary: 'Circulation Telemetry & Predictive Analytics',
    detail: 'The AI core aggregates the full borrowing cycle, recalculating reader recommendation scores, branch circulation velocity, and inventory health.',
    badge: 'Neural Signal',
    resolvedTitle: 'Insight Synthesized',
    resolvedDesc: 'Reader engagement score +14%. Collection utility index upgraded.',
    hardwareStatus: 'ERP Feedback Loop',
    hardwareDesc: 'Automated insight published to Dean & Library Director dashboard.'
  }
];

export default function DayInsideLibrary() {
  const [selectedStepIndex, setSelectedStepIndex] = useState(1);

  const current = workflowSteps[selectedStepIndex];

  return (
    <section className="relative z-10 py-16 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 bg-white/80 dark:bg-[#070b18]/70 backdrop-blur-xl overflow-hidden border-t border-b border-slate-200/80 dark:border-white/10 transition-colors duration-200">
      {/* Ambient background glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-full max-w-[700px] h-[350px] bg-indigo-500/10 dark:bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
            <Sparkles size={13} className="text-purple-600 dark:text-cyan-400 animate-pulse" />
            Autonomous Lifecycle
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.15]">
            A Day Inside <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Your Library.</span>
          </h2>
          <p className="mt-2 sm:mt-3 text-slate-600 dark:text-slate-300 text-xs sm:text-base font-normal">
            From acquisition to insight &mdash; every operational step powered by seamless AI orchestration.
          </p>
        </div>

        {/* 7-Step Interactive Pipeline Track */}
        <div className="relative mb-8 sm:mb-14">
          {/* Connector Line */}
          <div className="hidden md:block absolute top-1/2 left-0 right-0 h-[2px] bg-slate-200 dark:border-white/10 -translate-y-1/2 z-0" />
          
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 sm:gap-3 relative z-10">
            {workflowSteps.map((step, idx) => {
              const Icon = step.icon;
              const isSelected = selectedStepIndex === idx;
              return (
                <button
                  key={step.step}
                  onClick={() => setSelectedStepIndex(idx)}
                  className={`flex flex-col items-center p-2.5 sm:p-4 rounded-xl sm:rounded-2xl border transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? 'border-purple-500 dark:border-cyan-400 bg-white dark:bg-[#111a35] text-slate-900 dark:text-white shadow-lg sm:shadow-xl shadow-purple-500/15 dark:shadow-cyan-500/20 scale-[1.02] sm:scale-105 ring-1 ring-purple-500/30 dark:ring-cyan-400/30'
                      : 'border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 text-slate-600 dark:text-slate-400 hover:border-purple-400 dark:hover:border-cyan-400 hover:text-slate-900 dark:hover:text-white shadow-sm'
                  }`}
                >
                  <div
                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center mb-1.5 sm:mb-2 transition-all ${
                      isSelected
                        ? 'bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 text-white shadow-md shadow-purple-500/25'
                        : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon size={16} className="sm:hidden" />
                    <Icon size={18} className="hidden sm:block" />
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-mono text-purple-600 dark:text-cyan-400 font-bold mb-0.5">0{step.step}</span>
                  <span className="text-[11px] sm:text-xs font-bold text-center leading-tight truncate w-full">{step.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Workflow Stage Detail Cards */}
        <div className="grid lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          
          {/* Main Visual & Details Card */}
          <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-5 sm:p-8 shadow-xl shadow-purple-500/5 dark:shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <span className="px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full bg-purple-500/10 dark:bg-purple-500/15 border border-purple-500/25 dark:border-purple-400/30 text-purple-700 dark:text-purple-300 text-[10px] sm:text-xs font-extrabold uppercase tracking-wider font-mono">
                  Stage {current.step}: {current.title}
                </span>
                <span className="text-[10px] sm:text-xs font-mono text-slate-500 dark:text-slate-400 font-semibold">{current.badge}</span>
              </div>

              <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2 sm:mb-3 leading-snug">
                {current.summary}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                {current.detail}
              </p>
            </div>

            <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
              <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Automated Pipeline</span>
              <span className="text-[11px] sm:text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={13} /> Autonomous Sync Active
              </span>
            </div>
          </div>

          {/* Verification Cards (2 Stacked) */}
          <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4 sm:gap-6">
            
            {/* Resolution Check Card */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-4 sm:p-6 shadow-xl shadow-purple-500/5 dark:shadow-none flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-purple-500/15 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3 sm:mb-4 shadow-sm">
                  <Database size={18} />
                </div>
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white mb-1.5 sm:mb-2">
                  {current.resolvedTitle}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {current.resolvedDesc}
                </p>
              </div>
              <div className="mt-4 sm:mt-6 text-[9.5px] sm:text-[10px] font-mono text-purple-700 dark:text-cyan-400 uppercase tracking-wider font-bold">
                System Verification: PASS
              </div>
            </div>

            {/* Hardware & User Impact Card */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-4 sm:p-6 shadow-xl shadow-purple-500/5 dark:shadow-none flex flex-col justify-between">
              <div>
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-cyan-500/15 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-3 sm:mb-4 shadow-sm">
                  <Cpu size={18} />
                </div>
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white mb-1.5 sm:mb-2">
                  {current.hardwareStatus}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {current.hardwareDesc}
                </p>
              </div>
              <div className="mt-4 sm:mt-6 text-[9.5px] sm:text-[10px] font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-wider font-bold">
                Hardware Link: CONNECTED
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}

