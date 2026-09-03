'use client';
import React from 'react';
import { ShieldCheck, Save, Lock, Eye, Monitor } from 'lucide-react';

/**
 * DrmSettingsTab
 * Single Responsibility: Form controls for digital rights management, concurrent reader seat enforcement, canvas watermarks, and anti-piracy shields.
 */
export default function DrmSettingsTab({ form, onChange, onSubmit, isSaving }) {
  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-3xl">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck className="text-emerald-600 dark:text-emerald-400" size={18} />
            Digital Rights Management (DRM) & E-Book Policy
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure digital media licensing rules, concurrent reading seat caps, dynamic canvas watermarks, and anti-piracy protections.
          </p>
        </div>
        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${form.drmEnabled ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
          {form.drmEnabled ? 'DRM ACTIVE' : 'DRM DISABLED'}
        </span>
      </div>

      {/* Master Toggle */}
      <div className="flex items-center justify-between p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] dark:bg-emerald-500/[0.05]">
        <div>
          <p className="font-bold text-slate-900 dark:text-white text-xs">Enforce Digital DRM Guard</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Globally activates concurrent reader seat validation and active heartbeat tracking</p>
        </div>
        <input
          type="checkbox"
          checked={Boolean(form.drmEnabled)}
          onChange={(e) => onChange({ drmEnabled: e.target.checked })}
          className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
        />
      </div>

      {/* Concurrency & Seat Controls */}
      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Session & Licensing Limits</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Max Concurrent Sessions / User</label>
            <input
              type="number"
              min="1"
              max="10"
              value={form.maxConcurrentSessions ?? 2}
              onChange={(e) => onChange({ maxConcurrentSessions: parseInt(e.target.value, 10) || 1 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Simultaneous active browser tabs</span>
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Heartbeat Inactivity Timeout</label>
            <select
              value={form.heartbeatTimeoutMinutes ?? 15}
              onChange={(e) => onChange({ heartbeatTimeoutMinutes: parseInt(e.target.value, 10) })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white cursor-pointer"
            >
              <option value="5">5 minutes</option>
              <option value="15">15 minutes (Standard)</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
            </select>
            <span className="text-[10px] text-slate-400">Releases reading seat on idle</span>
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Digital Loan Duration (Days)</label>
            <input
              type="number"
              min="1"
              max="90"
              value={form.maxDigitalBorrowDays ?? 14}
              onChange={(e) => onChange({ maxDigitalBorrowDays: parseInt(e.target.value, 10) || 14 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Auto-expires access lease</span>
          </div>
        </div>
      </div>

      {/* Anti-Piracy & Protection Controls */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Canvas & Content Protection</h4>
        {[
          { field: 'watermarkEnabled', label: 'Dynamic Canvas Watermarking', desc: 'Overlays authenticated reader email and session timestamp on pages to deter screen recordings' },
          { field: 'restrictClipboard', label: 'Text Extraction & Clipboard Shield', desc: 'Disables right-click, text selection and bulk copy-paste on digital publications' },
          { field: 'offlineLeaseEnabled', label: 'Encrypted Offline Reading Vault', desc: 'Permits cryptographically cached reading offline with time-bombed expiration' }
        ].map(row => (
          <div key={row.field} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-xs">{row.label}</p>
              <p className="text-[10px] text-slate-400">{row.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form[row.field])}
              onChange={(e) => onChange({ [row.field]: e.target.checked })}
              className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
            />
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save DRM Policies'}
        </button>
      </div>
    </form>
  );
}
