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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0f172a] border border-cyan-500/40 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck size={18} className="text-cyan-500" /> Convert Guest to Official Member
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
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

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button onClick={onClose} className="btn btn-secondary text-xs rounded-xl">
              Cancel
            </button>
            <button
              onClick={() => onConfirm(visitor.id)}
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md"
            >
              {submitting ? 'Converting...' : 'Confirm Upgrade'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
