import React from 'react';
import { UserCheck, X } from 'lucide-react';

/**
 * GuestConvertModal
 * Single Responsibility: Modal form for converting a guest account into an official library member.
 */
export default function GuestConvertModal({
  isOpen,
  visitor,
  convertPlan,
  setConvertPlan,
  submitting,
  onClose,
  onConfirm
}) {
  if (!isOpen || !visitor) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#0f172a] border border-cyan-500/40 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck size={18} className="text-cyan-500" /> Convert Guest to Official Member
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-slate-800 dark:text-slate-200 space-y-1">
            <div className="font-bold">Guest: {visitor.full_name} ({visitor.guest_code})</div>
            <div className="text-slate-400 text-[11px]">
              Email: {visitor.email || 'Will generate internal member address'}
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Select Membership Plan</label>
            <select
              value={convertPlan}
              onChange={(e) => setConvertPlan(e.target.value)}
              className="input-field text-xs w-full font-bold"
            >
              <option value="standard">Standard Member (3 Books Loan Limit)</option>
              <option value="student">Student Pass (5 Books Loan Limit)</option>
              <option value="premium">Premium Scholar (10 Books + Digital DRM)</option>
            </select>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Upgrading will automatically provision a full member account, retain complete guest visit history, and dispatch a welcome notification.
          </p>
        </div>

        {/* Fixed Footer */}
        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070d19]/60 shrink-0">
          <button type="button" onClick={onClose} className="btn btn-secondary text-xs rounded-xl">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(visitor.id)}
            disabled={submitting}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md disabled:opacity-50 transition"
          >
            {submitting ? 'Converting...' : 'Confirm Upgrade'}
          </button>
        </div>
      </div>
    </div>
  );
}
