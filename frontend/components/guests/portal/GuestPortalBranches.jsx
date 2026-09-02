import React from 'react';
import { MapPin, Phone } from 'lucide-react';

/**
 * GuestPortalBranches
 * Single Responsibility: Physical library branch directory cards for visitors.
 */
export default function GuestPortalBranches({ branches = [] }) {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <MapPin className="text-indigo-500" size={24} /> Library Branch Directory
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Find branch locations, contact numbers, and physical access rules across our library system.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {branches.map((br) => (
          <div key={br.id} className="glass-card p-6 rounded-3xl border border-slate-200 dark:border-white/10 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
              <MapPin size={22} />
            </div>
            <div>
              <h3 className="text-base font-bold">{br.name}</h3>
              <span className="text-[10px] font-mono font-semibold bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded text-slate-400">
                Code: {br.code}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2">
              <MapPin size={14} className="shrink-0 mt-0.5 text-indigo-400" /> {br.address || 'Central City Campus'}
            </p>
            {br.contactPhone && (
              <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2 font-mono">
                <Phone size={14} className="shrink-0 text-indigo-400" /> {br.contactPhone}
              </p>
            )}
            <div className="pt-3 border-t border-slate-200 dark:border-white/10 text-[11px] text-slate-500 flex justify-between">
              <span>Facilities: Reading Room, WiFi</span>
              <span className="text-emerald-400 font-semibold">Active</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
