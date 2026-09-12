'use client';

import {
  ShieldCheck, Key, Building2, FileText, Lock,
  Fingerprint, TrendingUp, Users, Activity,
  CheckCircle2
} from 'lucide-react';

const securityFeatures = [
  { icon: ShieldCheck, label: 'RBAC', title: 'Role-Based Access', desc: 'Strict granular permission matrices for staff and members.' },
  { icon: Key, label: 'JWT', title: 'Cryptographic Auth', desc: 'Secure stateless session tokens with refresh rotation.' },
  { icon: Building2, label: 'Tenant Isolation', title: 'Isolated Schemas', desc: 'Dedicated institutional data silos and branch tenancy.' },
  { icon: FileText, label: 'Audit Logs', title: 'Immutable Logs', desc: 'Tamper-proof event logs recording every critical action.' },
  { icon: Lock, label: 'Encryption', title: 'End-to-End TLS 1.3', desc: 'AES-256 encryption at rest and in transit.' },
  { icon: Fingerprint, label: 'Access Control', title: 'Hardware Gates', desc: 'RFID turnstiles and biometric access synchronization.' },
];

export default function SecurityAndAnalytics() {
  return (
    <section className="relative z-10 py-16 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 bg-white/80 dark:bg-[#070b18]/70 text-slate-900 dark:text-white overflow-hidden border-t border-b border-slate-200/80 dark:border-white/10 transition-colors duration-200">
      {/* Background glow accents */}
      <div className="absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-purple-500/10 dark:bg-purple-600/10 rounded-full blur-[140px] sm:blur-[150px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-cyan-500/10 dark:bg-cyan-600/10 rounded-full blur-[140px] sm:blur-[150px] pointer-events-none" />

      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-6 sm:gap-10 items-stretch">

          {/* ================= LEFT COLUMN: SECURITY COMPLIANCE ================= */}
          <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-5 sm:p-8 shadow-xl shadow-purple-500/5 dark:shadow-2xl flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-[#0e122b]/90 border border-emerald-500/25 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
                <ShieldCheck size={13} /> Enterprise Hardened
              </div>

              <h3 className="text-xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.2]">
                Your Data. Your Library. <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Your Control.</span>
              </h3>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal">
                Enterprise-grade security architecture designed to safeguard institutional records, student privacy, and proprietary archives.
              </p>

              {/* 6 Security Grid Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3 my-5 sm:my-6">
                {securityFeatures.map((sec, i) => {
                  const Icon = sec.icon;
                  return (
                    <div
                      key={i}
                      className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-[#080d1e]/80 hover:border-emerald-400/60 dark:hover:border-emerald-400/50 hover:bg-white dark:hover:bg-[#111a35] transition-all flex flex-col justify-between shadow-xs"
                    >
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-50 dark:bg-white/5 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-1.5 sm:mb-2 shadow-xs">
                        <Icon size={14} className="sm:hidden" />
                        <Icon size={16} className="hidden sm:block" />
                      </div>
                      <div>
                        <div className="text-[11px] sm:text-xs font-extrabold text-slate-900 dark:text-white truncate">{sec.label}</div>
                        <div className="text-[9.5px] sm:text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug line-clamp-1 font-medium">{sec.title}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 sm:pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-bold text-[11px] sm:text-xs">
                <CheckCircle2 size={13} /> SOC2 Type II &amp; FERPA Ready
              </span>
              <span className="font-mono text-[10px] sm:text-[11px] font-semibold">Zero Data Leaks</span>
            </div>
          </div>

          {/* ================= RIGHT COLUMN: ADVANCED ANALYTICS ================= */}
          <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-5 sm:p-8 shadow-xl shadow-purple-500/5 dark:shadow-2xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 dark:bg-[#0e122b]/90 border border-cyan-500/25 dark:border-cyan-500/40 text-cyan-800 dark:text-cyan-400 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
                <Activity size={13} /> Telemetry Stream
              </div>

              <h3 className="text-xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.2]">
                Powerful Analytics. <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Smarter Decisions.</span>
              </h3>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal">
                Turn raw checkout telemetry into long-term institutional strategy with automated trend projections.
              </p>

              {/* Glowing SVG Wave Sparkline Chart */}
              <div className="relative my-5 sm:my-6 p-3 sm:p-4 rounded-2xl bg-slate-100/90 dark:bg-[#080d1e] border border-slate-200 dark:border-white/10 overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-700 dark:text-slate-300 truncate">Circulation Velocity</span>
                  <span className="text-[9px] sm:text-[10px] font-mono text-cyan-700 dark:text-cyan-400 font-bold shrink-0">LIVE TELEMETRY</span>
                </div>

                <div className="h-24 sm:h-32 w-full relative flex items-end">
                  <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 400 120">
                    <defs>
                      <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                      </linearGradient>
                      <linearGradient id="lineGradient" x1="0%" y1="0%" x2="1" y2="0">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="50%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#06b6d4" />
                      </linearGradient>
                    </defs>

                    {/* Area Fill */}
                    <path
                      d="M 0 90 Q 50 40 100 70 T 200 40 T 300 20 T 400 10 L 400 120 L 0 120 Z"
                      fill="url(#areaGradient)"
                    />

                    {/* Glowing Stroke */}
                    <path
                      d="M 0 90 Q 50 40 100 70 T 200 40 T 300 20 T 400 10"
                      fill="none"
                      stroke="url(#lineGradient)"
                      strokeWidth="3.5"
                    />

                    {/* Peak Point Glowing Nodes */}
                    <circle cx="300" cy="20" r="4" fill="#38bdf8" className="animate-ping opacity-75" />
                    <circle cx="300" cy="20" r="4" fill="#6366f1" />
                    <circle cx="400" cy="10" r="4" fill="#06b6d4" />
                  </svg>
                </div>
              </div>

              {/* 3 Metric Summary Chips */}
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center">
                <div className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-slate-50/80 dark:bg-[#080d1e]/80 border border-slate-200/80 dark:border-white/10 shadow-xs">
                  <div className="text-[11px] sm:text-sm font-black text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-0.5 font-mono">
                    <TrendingUp size={11} className="sm:hidden" />
                    <TrendingUp size={13} className="hidden sm:block" />
                    <span>+18.4%</span>
                  </div>
                  <span className="text-[8px] sm:text-[9px] text-slate-500 dark:text-slate-400 block mt-0.5 font-medium truncate">Circulation</span>
                </div>

                <div className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-slate-50/80 dark:bg-[#080d1e]/80 border border-slate-200/80 dark:border-white/10 shadow-xs">
                  <div className="text-[11px] sm:text-sm font-black text-cyan-700 dark:text-cyan-400 flex items-center justify-center gap-0.5 font-mono">
                    <Users size={11} className="sm:hidden" />
                    <Users size={13} className="hidden sm:block" />
                    <span>+12.7%</span>
                  </div>
                  <span className="text-[8px] sm:text-[9px] text-slate-500 dark:text-slate-400 block mt-0.5 font-medium truncate">Members</span>
                </div>

                <div className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-slate-50/80 dark:bg-[#080d1e]/80 border border-slate-200/80 dark:border-white/10 shadow-xs">
                  <div className="text-[11px] sm:text-sm font-black text-purple-700 dark:text-purple-400 flex items-center justify-center gap-0.5 font-mono">
                    <Activity size={11} className="sm:hidden" />
                    <Activity size={13} className="hidden sm:block" />
                    <span>94%</span>
                  </div>
                  <span className="text-[8px] sm:text-[9px] text-slate-500 dark:text-slate-400 block mt-0.5 font-medium truncate">Collection</span>
                </div>
              </div>
            </div>

            <div className="pt-3 sm:pt-4 mt-3 sm:mt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
              <span>Predictive Models: <strong className="text-slate-900 dark:text-white font-bold">Auto-Recalibrating</strong></span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

