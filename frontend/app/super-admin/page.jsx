'use client';
import React, { useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, ExternalLink, ArrowRight, Server, ShieldAlert, Cpu } from 'lucide-react';

export default function SuperAdminGatewayPage() {
  const SUPER_ADMIN_URL = 'http://localhost:3001/login';

  return (
    <div className="min-h-screen bg-[#070b18] text-white flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Background Ambient Glows */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[140px]" />

      <div className="w-[520px] max-w-full p-8 sm:p-10 border border-white/10 shadow-2xl bg-[#0f172a]/90 backdrop-blur-2xl rounded-3xl relative z-10 text-center">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 via-violet-600 to-indigo-600 flex items-center justify-center text-white mx-auto mb-6 shadow-xl shadow-purple-500/30 border border-purple-400/30">
          <ShieldCheck size={32} />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-xs font-semibold mb-4">
          <Cpu size={14} className="text-purple-400" /> Dedicated Control Plane
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-3">
          Super Admin Platform Console
        </h1>

        <p className="text-slate-300 text-sm leading-relaxed mb-6">
          For security and architectural isolation, the <strong>LIBRARICORE Super Admin Control Plane</strong> runs on an independent runtime service at <strong>Port 3001</strong>.
        </p>

        <div className="p-4 rounded-2xl border border-white/10 bg-white/5 text-left mb-6 space-y-2">
          <div className="text-xs font-bold text-slate-200 flex items-center gap-2">
            <Server size={14} className="text-purple-400" /> Standalone Platform URL
          </div>
          <div className="text-xs text-slate-400 font-mono bg-black/40 p-2.5 rounded-xl border border-white/5 break-all select-all">
            {SUPER_ADMIN_URL}
          </div>
        </div>

        <div className="space-y-3">
          <a
            href={SUPER_ADMIN_URL}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm tracking-wide shadow-lg shadow-purple-600/30 border border-purple-400/30 transition-all flex items-center justify-center gap-2"
          >
            Launch Super Admin Console <ExternalLink size={16} />
          </a>

          <Link
            href="/login"
            className="w-full py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white font-semibold text-xs border border-white/10 transition-all flex items-center justify-center gap-2"
          >
            ← Return to LIBRARICORE Portal (Port 3000)
          </Link>
        </div>
      </div>
    </div>
  );
}
