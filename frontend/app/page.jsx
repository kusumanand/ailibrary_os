'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowRight, BarChart3, BellRing, BookCopy, BookOpenCheck, Building2,
  Check, ChevronRight, CircleCheck, Database, Fingerprint, Layers3,
  LockKeyhole, Menu, ShieldCheck, Sparkles, UsersRound, X
} from 'lucide-react';

const capabilities = [
  { icon: Building2, title: 'Multi-tenant Isolation', text: 'Every library, branch, member, and transaction is strictly isolated at PostgreSQL schema boundaries.' },
  { icon: Fingerprint, title: 'Role-Based Access Control', text: 'Granular permissions tailored for Super Admins, Tenant Admins, Head Librarians, Staff, Members, and Public Guests.' },
  { icon: BarChart3, title: 'Live Library Intelligence', text: 'Real-time dashboard telemetry tracking active circulation, overdue fines, catalog health, and member activity.' },
  { icon: ShieldCheck, title: 'Enterprise Security Architecture', text: 'JWT dual-token sessions, refresh-token rotation, server-side feature gates, and tamper-proof audit trails.' },
  { icon: BookCopy, title: 'Smart Circulation Engine', text: 'High-speed issue, return, renewal, barcode scanning, automated fine calculations, and hold queues.' },
  { icon: Sparkles, title: 'AI Demand Forecasting', text: 'Predictive analytics, high-interest book signals, dead-stock detection, and automated stock replenishment.' }
];

const workflows = [
  ['01', 'Register Library Tenant', 'Provision your dedicated SaaS tenant, set up primary branches, and choose your subscription tier.'],
  ['02', 'Catalog & Inventory Setup', 'Add books, physical copies, barcodes, rack locations, categories, and custom borrowing rules.'],
  ['03', 'Automated Daily Circulation', 'Serve readers faster using integrated barcode scanning, auto checkout, and automated email/SMS alerts.'],
  ['04', 'Operational Analytics & Growth', 'Leverated live dashboard analytics, financial audit logs, AI forecasting, and multi-branch resource sharing.']
];

function Metric({ label, value, color = 'bg-indigo-400' }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${color} animate-pulse`} />
        <span className="text-xl font-extrabold tracking-tight text-white">{value}</span>
      </div>
      <p className="mt-1 text-[11px] font-medium text-slate-400">{label}</p>
    </div>
  );
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-hidden bg-[#070b14] text-white selection:bg-indigo-500/30 font-sans">
      {/* Glow Effects */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px] bg-[radial-gradient(ellipse_at_50%_-10%,rgba(99,102,241,.25),transparent_58%)]" />

      {/* Header Bar */}
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="AI Library OS home">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 shadow-lg shadow-indigo-500/30">
            <Layers3 size={22} className="text-white" />
          </span>
          <span>
            <strong className="block text-base font-extrabold tracking-tight">AI Library OS</strong>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Enterprise Library SaaS
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-300 md:flex">
          <a href="#platform" className="hover:text-white transition-colors">Capabilities</a>
          <a href="#workflows" className="hover:text-white transition-colors">Workflows</a>
          <a href="#security" className="hover:text-white transition-colors">Security</a>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link href="/login" className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors">
            Sign In
          </Link>
          <Link href="/signup" className="btn btn-primary rounded-xl px-5 py-2.5 text-xs font-bold">
            Create Library Workspace <ArrowRight size={15} />
          </Link>
        </div>

        <button 
          className="rounded-xl border border-white/10 p-2 text-slate-300 md:hidden" 
          onClick={() => setMenuOpen(!menuOpen)} 
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="relative z-20 mx-6 rounded-2xl border border-white/10 bg-[#0d1424] p-5 md:hidden space-y-4">
          <div className="flex flex-col gap-3 text-sm font-semibold">
            <a href="#platform" onClick={() => setMenuOpen(false)}>Capabilities</a>
            <a href="#workflows" onClick={() => setMenuOpen(false)}>Workflows</a>
            <a href="#security" onClick={() => setMenuOpen(false)}>Security</a>
            <hr className="border-white/10" />
            <Link href="/login" className="text-slate-300">Sign In</Link>
            <Link href="/signup" className="btn btn-primary justify-center rounded-xl py-2.5">
              Create Library Workspace
            </Link>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <main className="relative z-10">
        <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-24 pt-12 lg:grid-cols-[1.05fr_.95fr] lg:px-8 lg:pb-32 lg:pt-20">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-400/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-300">
              <Sparkles size={14} className="text-indigo-400" /> Purpose-built for modern multi-branch institutions
            </div>

            <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Next-Gen Library Operations. <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-cyan-300 bg-clip-text text-transparent">Unified in One SaaS Platform.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              AI Library OS gives libraries a single, role-governed operating system to streamline cataloging, circulation kiosk tasks, members, DRM assets, subscriptions, and AI-driven intelligence.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link href="/signup" className="btn btn-primary px-6 py-3 text-sm rounded-xl font-bold">
                Start Free Trial <ArrowRight size={17} />
              </Link>
              <Link href="/public-library" className="btn btn-secondary px-6 py-3 text-sm rounded-xl font-bold border-white/10 text-white hover:bg-white/10">
                Browse Public Catalog <BookOpenCheck size={17} />
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-slate-400">
              <span className="flex items-center gap-2">
                <CircleCheck size={16} className="text-emerald-400" /> PostgreSQL Multi-Tenancy
              </span>
              <span className="flex items-center gap-2">
                <CircleCheck size={16} className="text-emerald-400" /> Granular RBAC Permissions
              </span>
              <span className="flex items-center gap-2">
                <CircleCheck size={16} className="text-emerald-400" /> Instant Setup & Trial
              </span>
            </div>
          </div>

          {/* Interactive Preview Mockup */}
          <div className="relative mx-auto w-full max-w-[580px]">
            <div className="absolute -inset-10 rounded-full bg-indigo-600/20 blur-3xl" />
            <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0d1424]/90 p-5 shadow-2xl backdrop-blur-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500/20 text-indigo-300">
                    <BarChart3 size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">Metro Central Library</p>
                    <p className="text-[10px] text-slate-400">Live Workspace Telemetry</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-300 border border-emerald-400/20">
                  ONLINE
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Metric label="Catalog Books" value="14,820" />
                <Metric label="Active Members" value="3,410" color="bg-cyan-400" />
                <Metric label="Loans Today" value="284" color="bg-emerald-400" />
                <Metric label="Collected Fines" value="$1,240" color="bg-amber-400" />
              </div>

              {/* Chart Graphic */}
              <div className="mt-4 rounded-2xl border border-white/10 bg-[#080d19] p-4">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">Circulation & Loan Activity</p>
                    <p className="text-[10px] text-slate-500">Real-time daily transaction velocity</p>
                  </div>
                  <span className="text-[10px] font-mono text-cyan-400">30-day window</span>
                </div>
                <div className="flex h-28 items-end gap-2 px-1">
                  {[38, 55, 42, 78, 52, 92, 70, 85, 60, 78, 48, 88].map((h, i) => (
                    <div className="group flex flex-1 items-end" key={i}>
                      <div
                        style={{ height: `${h}%` }}
                        className="w-full rounded-t-md bg-gradient-to-t from-indigo-600 via-indigo-500 to-cyan-400 opacity-80 transition group-hover:opacity-100 group-hover:scale-y-105"
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex justify-between text-[10px] text-slate-500">
                  <span>Week 1</span>
                  <span>Week 2</span>
                  <span>Week 3</span>
                  <span>Week 4</span>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3.5">
                  <div className="flex gap-2.5">
                    <BellRing size={16} className="mt-0.5 shrink-0 text-amber-300" />
                    <div>
                      <p className="text-xs font-bold text-amber-100">Smart Overdue Alerts</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                        Automated SMS & email reminders triggered prior to due date expiry.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/[0.06] p-3.5">
                  <div className="flex gap-2.5">
                    <Sparkles size={16} className="mt-0.5 shrink-0 text-cyan-300" />
                    <div>
                      <p className="text-xs font-bold text-cyan-100">AI Stock Recommendations</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                        Restock alerts calculated from reader search patterns and hold queues.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Section */}
        <section id="platform" className="border-y border-white/10 bg-white/[0.015]">
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-widest text-indigo-400">Platform Features</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Engineered for High-Volume Library Networks.
              </h2>
              <p className="mt-3 text-slate-400 text-sm leading-relaxed">
                Everything your staff and members need—with enterprise-grade RBAC enforcement on every API route.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {capabilities.map(({ icon: Icon, title, text }) => (
                <article
                  key={title}
                  className="rounded-2xl border border-white/10 bg-[#0c1322]/70 p-6 backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-xl"
                >
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                    <Icon size={22} />
                  </span>
                  <h3 className="mt-5 text-base font-bold text-white">{title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Workflows Section */}
        <section id="workflows" className="mx-auto max-w-7xl px-6 py-20 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-cyan-400">Operational Rhythm</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Simple Setup. Rapid Operations.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                From initial tenant onboarding to daily barcode circulation, every step is streamlined for speed and data accuracy.
              </p>
              <Link href="/signup" className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300">
                Provision your institution workspace <ChevronRight size={16} />
              </Link>
            </div>

            <div className="grid gap-4">
              {workflows.map(([number, title, text]) => (
                <article key={number} className="flex gap-5 rounded-2xl border border-white/10 bg-white/[0.025] p-5 backdrop-blur-md">
                  <span className="text-base font-black text-indigo-400 font-mono">{number}</span>
                  <div>
                    <h3 className="text-sm font-bold text-white">{title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Security Section */}
        <section id="security" className="mx-auto max-w-7xl px-6 pb-24 lg:px-8">
          <div className="overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-900/30 via-[#0e1628] to-cyan-900/20 p-8 sm:p-12 shadow-2xl">
            <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_.8fr]">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-300">
                  <LockKeyhole size={15} /> Multi-Tenant Protection
                </div>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl text-white">
                  Security Built into Every Database Query.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                  Authentication tokens, tenant parameters, and authorization roles are cryptographically checked on every request before touching your library data.
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[
                    'JWT dual-token sessions & refresh rotation',
                    'Server-side RBAC and route authorization',
                    'Tenant-isolated PostgreSQL schemas',
                    'Plan-aware feature availability gates'
                  ].map((item) => (
                    <div className="flex items-center gap-2 text-xs text-slate-200" key={item}>
                      <Check size={16} className="text-emerald-400 shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#070c17]/80 p-6 backdrop-blur-xl">
                <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-400/10 text-emerald-400 border border-emerald-400/20">
                    <Database size={18} />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">Request Protection Pipeline</p>
                    <p className="text-[10px] text-slate-400">4-Stage Security Verification</p>
                  </div>
                </div>

                <div className="mt-5 space-y-3.5 text-xs">
                  {[
                    ['Identity Verification', 'Bearer JWT is validated against refresh store'],
                    ['Tenant Scope Binding', 'Tenant ID is derived from signed claims'],
                    ['RBAC Permission Check', 'Role authority checked for requested action'],
                    ['Database Isolation', 'Query scope locked strictly to tenant boundary']
                  ].map(([title, desc], index) => (
                    <div className="flex gap-3" key={title}>
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-indigo-500/20 text-[10px] font-bold text-indigo-300">
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-bold text-slate-200">{title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Footer Section */}
        <section className="border-t border-white/10 bg-[#080d19]">
          <div className="mx-auto max-w-7xl px-6 py-16 text-center lg:px-8">
            <UsersRound size={28} className="mx-auto text-indigo-400" />
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Ready to Upgrade Your Library Operations?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
              Provision your tenant workspace in minutes and explore all SaaS capabilities today.
            </p>
            <Link href="/signup" className="btn btn-primary mt-6 px-7 py-3 text-sm rounded-xl font-bold">
              Create Library Workspace <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#070b14]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>© {new Date().getFullYear()} AI Library OS Inc. All rights reserved.</span>
          <span>Enterprise Multi-Tenant SaaS Platform</span>
        </div>
      </footer>
    </div>
  );
}
