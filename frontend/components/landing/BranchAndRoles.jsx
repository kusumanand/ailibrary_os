'use client';

import { useState } from 'react';
import {
  Building2, MapPin, Shield, ArrowRight,
  CheckCircle2
} from 'lucide-react';
import Link from 'next/link';

const branches = [
  { id: 'bhopal', name: 'Bhopal Central', books: '12,482', members: '8,291', util: '94%', x: 50, y: 52 },
  { id: 'mumbai', name: 'Mumbai West Hub', books: '18,940', members: '14,200', util: '98%', x: 38, y: 64 },
  { id: 'delhi', name: 'Delhi NCR North', books: '24,100', members: '19,850', util: '96%', x: 48, y: 32 },
  { id: 'bangalore', name: 'Bengaluru Tech Wing', books: '16,750', members: '11,400', util: '92%', x: 49, y: 78 },
  { id: 'kolkata', name: 'Kolkata East Archive', books: '14,320', members: '9,120', util: '89%', x: 68, y: 50 },
];

const roles = [
  { id: 'tenant-admin', title: 'Tenant Admin', desc: 'Institution management, branch creation, staff onboarding, ERP integration & budget oversight.', color: 'from-indigo-500 to-cyan-500', badge: 'Tier 1' },
  { id: 'librarian', title: 'Librarian', desc: 'Cataloging, dead-stock reallocations, vendor PO generation, fine waivers & custom classification.', color: 'from-cyan-500 to-emerald-500', badge: 'Tier 2' },
  { id: 'asst-librarian', title: 'Assistant Librarian', desc: 'Front-desk checkouts, member registrations, shelf bay audits & barcode scanning.', color: 'from-emerald-500 to-teal-500', badge: 'Tier 3' },
  { id: 'member', title: 'Member', desc: 'Book search, 1-click reservations, digital loans, reading history & fine payment portal.', color: 'from-blue-500 to-indigo-500', badge: 'End-User' },
  { id: 'guest', title: 'Guest', desc: 'OPAC public search, kiosk visitor check-in & temporary pass browsing access.', color: 'from-slate-500 to-slate-700', badge: 'Public' },
];

export default function BranchAndRoles() {
  const [selectedBranch, setSelectedBranch] = useState(branches[0]);
  const [activeRole, setActiveRole] = useState(roles[0]);

  return (
    <section className="relative z-10 py-16 sm:py-24 lg:py-28 px-4 sm:px-6 lg:px-8 bg-transparent overflow-hidden transition-colors duration-200">
      {/* Radial lighting */}
      <div className="absolute top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-cyan-500/10 dark:bg-cyan-600/10 rounded-full blur-[140px] sm:blur-[160px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[500px] h-[350px] sm:h-[500px] bg-purple-500/10 dark:bg-purple-600/10 rounded-full blur-[140px] sm:blur-[160px] pointer-events-none" />

      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-6 sm:gap-10 items-stretch">

          {/* ================= COLUMN 1: MULTI-BRANCH MAP ================= */}
          <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-5 sm:p-8 shadow-xl shadow-purple-500/5 dark:shadow-2xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
                <Building2 size={13} /> Multi-Branch Network
              </div>
              <h3 className="text-xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.2]">
                One System. <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Every Branch.</span>
              </h3>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal">
                Manage all your academic, regional, and corporate branches under one unified cloud network.
              </p>
            </div>

            {/* Interactive Map Visual with Pins */}
            <div className="relative my-6 sm:my-8 h-56 sm:h-72 w-full rounded-2xl bg-slate-100/90 dark:bg-[#080d1e] border border-slate-200 dark:border-white/10 overflow-hidden flex items-center justify-center p-4">
              {/* Grid Background Pattern */}
              <div className="absolute inset-0 bg-[radial-gradient(#6366f115_1px,transparent_1px)] [background-size:20px_20px] opacity-70" />

              {/* Connecting Mesh Lines */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-purple-500/30 dark:stroke-cyan-500/30 stroke-1 stroke-dasharray-4">
                <line x1="50%" y1="52%" x2="38%" y2="64%" />
                <line x1="50%" y1="52%" x2="48%" y2="32%" />
                <line x1="50%" y1="52%" x2="49%" y2="78%" />
                <line x1="50%" y1="52%" x2="68%" y2="50%" />
              </svg>

              {/* Glowing Branch Markers */}
              {branches.map((b) => {
                const isSelected = selectedBranch.id === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBranch(b)}
                    style={{ left: `${b.x}%`, top: `${b.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer transition-all z-20 ${
                      isSelected ? 'scale-115 sm:scale-125' : 'hover:scale-110'
                    }`}
                  >
                    <div className="relative flex items-center justify-center">
                      <span className={`animate-ping absolute inline-flex h-5 w-5 sm:h-6 sm:w-6 rounded-full opacity-75 ${
                        isSelected ? 'bg-purple-500 dark:bg-cyan-400' : 'bg-purple-400'
                      }`} />
                      <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center shadow-lg ${
                        isSelected
                          ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white font-black'
                          : 'bg-white dark:bg-[#0c1328] border border-slate-200 dark:border-white/20 text-slate-700 dark:text-slate-300 shadow-sm'
                      }`}>
                        <MapPin size={11} className="sm:hidden" />
                        <MapPin size={12} className="hidden sm:block" />
                      </div>
                    </div>
                  </button>
                );
              })}

              {/* Floating Selected Branch HUD Card */}
              <div className="absolute bottom-2 right-2 left-2 sm:left-auto sm:right-3 sm:bottom-3 z-30 sm:max-w-[210px] p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white/95 dark:bg-[#0c1328]/95 border border-slate-200 dark:border-white/15 backdrop-blur-xl shadow-xl">
                <div className="flex items-center justify-between sm:justify-start gap-1.5 text-xs font-black text-slate-900 dark:text-cyan-300 mb-1.5 sm:mb-2">
                  <div className="flex items-center gap-1.5">
                    <MapPin size={12} className="text-purple-600 dark:text-cyan-400" />
                    <span>{selectedBranch.name}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1 sm:gap-1.5 text-center text-[9px] sm:text-[10px] mb-1.5 sm:mb-2 font-mono">
                  <div className="p-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/5">
                    <span className="text-slate-500 dark:text-slate-400 block text-[7.5px] sm:text-[8px]">Books</span>
                    <strong className="text-slate-900 dark:text-white font-bold">{selectedBranch.books}</strong>
                  </div>
                  <div className="p-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/5">
                    <span className="text-slate-500 dark:text-slate-400 block text-[7.5px] sm:text-[8px]">Members</span>
                    <strong className="text-slate-900 dark:text-white font-bold">{selectedBranch.members}</strong>
                  </div>
                  <div className="p-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/5">
                    <span className="text-slate-500 dark:text-slate-400 block text-[7.5px] sm:text-[8px]">Util</span>
                    <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{selectedBranch.util}</strong>
                  </div>
                </div>
                <Link
                  href="/login"
                  className="flex items-center justify-center gap-1 w-full py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider transition-colors shadow-xs"
                >
                  <span>Book Search</span> <ArrowRight size={10} />
                </Link>
              </div>
            </div>

            {/* Bottom branch quick selectors */}
            <div className="flex flex-wrap gap-1.5 sm:gap-2 pt-2">
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedBranch(b)}
                  className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[10px] sm:text-[11px] font-bold transition-all cursor-pointer ${
                    selectedBranch.id === b.id
                      ? 'bg-purple-500/15 text-purple-800 dark:bg-cyan-500/20 dark:text-cyan-300 border border-purple-400 dark:border-cyan-500/40'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/10'
                  }`}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>

          {/* ================= COLUMN 2: BUILT FOR EVERYONE (ROLES) ================= */}
          <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0c1328]/85 backdrop-blur-xl p-5 sm:p-8 shadow-xl shadow-purple-500/5 dark:shadow-2xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

            <div>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 dark:bg-[#0e122b]/90 border border-purple-500/25 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 text-[11px] font-semibold tracking-wide mb-4 shadow-sm backdrop-blur-md">
                <Shield size={13} /> Granular Security &amp; RBAC
              </div>
              <h3 className="text-xl sm:text-3xl font-serif font-bold text-slate-900 dark:text-white tracking-tight leading-[1.2]">
                Built for <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 dark:from-purple-400 dark:via-indigo-300 dark:to-cyan-400 bg-clip-text text-transparent">Everyone.</span>
              </h3>
              <p className="mt-2 sm:mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal">
                Role-based access control with zero privilege escalation. Engineered for every tier of your institution.
              </p>
            </div>

            {/* Role Orbital Grid & Active Details */}
            <div className="my-5 sm:my-6 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {roles.map((r) => {
                  const isSelected = activeRole.id === r.id;
                  return (
                    <button
                      key={r.id}
                      onClick={() => setActiveRole(r)}
                      className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-purple-500 dark:border-cyan-400 bg-white dark:bg-[#111a35] text-purple-950 dark:text-white shadow-md scale-[1.01] sm:scale-[1.02] ring-1 ring-purple-500/30 dark:ring-cyan-400/30'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#080d1e]/80 text-slate-600 dark:text-slate-400 hover:border-purple-400 dark:hover:border-cyan-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1 sm:mb-1.5">
                        <span className="text-[8.5px] sm:text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-purple-100 dark:bg-white/10 text-purple-800 dark:text-purple-300">
                          {r.badge}
                        </span>
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-purple-600 dark:bg-cyan-400 animate-pulse" />}
                      </div>
                      <div className="text-[11px] sm:text-xs font-extrabold leading-tight text-slate-900 dark:text-white truncate">{r.title}</div>
                    </button>
                  );
                })}
              </div>

              {/* Active Role Feature Breakdown */}
              <div className="p-4 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-50/80 dark:bg-[#080d1e]/80 border border-slate-200/80 dark:border-white/10 backdrop-blur-xl mt-3 sm:mt-4">
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                  <span className="text-[11px] sm:text-xs font-black text-purple-800 dark:text-purple-300 uppercase tracking-wider">
                    {activeRole.title} Scope
                  </span>
                  <span className="text-[9.5px] sm:text-[10px] text-emerald-700 dark:text-emerald-400 font-mono flex items-center gap-1 font-semibold">
                    <CheckCircle2 size={11} /> RBAC Enforcement Active
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {activeRole.desc}
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
              <span>Tenant Security: <strong className="text-slate-900 dark:text-white font-bold">Postgres RLS Active</strong></span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

