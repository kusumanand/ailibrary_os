'use client';
import React from 'react';
import { Users, Save, Shield, UserCheck } from 'lucide-react';

/**
 * MemberSettingsTab
 * Single Responsibility: Form controls for member self-registration, auto-approval rules, and member ID serialization.
 */
export default function MemberSettingsTab({ form, onChange, onSubmit, isSaving }) {
  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-2xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Users className="text-blue-600 dark:text-blue-400" size={18} />
          Member Registration & Governance Policies
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure public portal self-onboarding, staff approval requirements, borrower limits, and membership ID formatting.
        </p>
      </div>

      <div className="space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            Membership ID Prefix
          </label>
          <input
            type="text"
            value={form.memberIdPrefix || 'MEM'}
            onChange={(e) => onChange({ memberIdPrefix: e.target.value.toUpperCase() })}
            placeholder="MEM"
            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono uppercase"
          />
          <span className="text-[10px] text-slate-400">
            Preview format: <strong className="font-mono text-blue-600 dark:text-blue-400">{form.memberIdPrefix || 'MEM'}-10042</strong>
          </span>
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            Default Maximum Books Borrowable
          </label>
          <input
            type="number"
            min="1"
            max="50"
            value={form.maxBooksPerMember ?? 5}
            onChange={(e) => onChange({ maxBooksPerMember: parseInt(e.target.value, 10) || 5 })}
            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
          />
          <span className="text-[10px] text-slate-400">Global fallback limit when no membership plan applies</span>
        </div>

        {/* Toggles */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">Enable Public Member Self-Registration</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Allows students and public members to submit membership requests via the Online Public Access Catalog (OPAC)
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.memberSelfRegistrationEnabled ?? true)}
              onChange={(e) => onChange({ memberSelfRegistrationEnabled: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
            <div>
              <p className="font-bold text-slate-900 dark:text-white">Auto-Approve Guest-to-Member Conversions</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Instantly activates digital borrower privileges without requiring manual librarian review
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form.memberAutoApprovalEnabled ?? false)}
              onChange={(e) => onChange({ memberAutoApprovalEnabled: e.target.checked })}
              className="w-4 h-4 text-blue-600 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Member Policies'}
        </button>
      </div>
    </form>
  );
}
