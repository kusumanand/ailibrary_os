import React from 'react';
import { Building2, Clock, ShieldAlert, LogOut } from 'lucide-react';

/**
 * KioskHeaderBar
 * Single Responsibility: Top status bar displaying tenant/branch info, clock, idle auto-reset timer, staff status, and exit button.
 */
export default function KioskHeaderBar({
  session,
  currentTime,
  activeMode,
  idleTimeLeft,
  staffInfo,
  onOpenStaffModal,
  onExitKiosk
}) {
  return (
    <header className="bg-[#111827] border border-white/10 rounded-2xl p-4 md:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xl">
      <div className="flex items-center gap-3.5">
        <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center font-black text-xl shadow-lg shadow-purple-500/30">
          AI
        </div>
        <div>
          <h1 className="text-lg md:text-xl font-black tracking-tight flex items-center gap-2">
            {session?.tenantName || 'AI Library OS'}
            <span className="text-xs font-bold text-purple-400 bg-purple-950/60 border border-purple-800/60 px-2.5 py-0.5 rounded-full uppercase">
              Self-Service Kiosk
            </span>
          </h1>
          <p className="text-xs text-slate-400 font-medium flex items-center gap-2 mt-0.5">
            <Building2 size={13} className="text-purple-400" />
            {session?.branchName || 'Main Library Branch'} • <Clock size={13} className="text-indigo-400" /> {currentTime}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {activeMode !== 'home' && (
          <div className="flex items-center gap-2 bg-purple-950/40 border border-purple-500/30 px-3 py-1.5 rounded-xl text-xs font-bold text-purple-300">
            <Clock size={14} className="animate-spin text-purple-400" /> Auto-Reset in {idleTimeLeft}s
          </div>
        )}

        {staffInfo ? (
          <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-950 border border-emerald-500/40 text-emerald-400 flex items-center gap-1.5">
            <ShieldAlert size={14} /> Staff: {staffInfo.staffName}
          </span>
        ) : (
          <button
            onClick={onOpenStaffModal}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 flex items-center gap-1.5 transition-all"
          >
            <ShieldAlert size={14} className="text-amber-400" /> Staff Override
          </button>
        )}

        {activeMode !== 'home' && (
          <button
            onClick={onExitKiosk}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1.5 shadow-lg shadow-rose-600/30 transition-all"
          >
            <LogOut size={14} /> Exit Kiosk
          </button>
        )}
      </div>
    </header>
  );
}
