import React, { useState } from 'react';
import { X, ShieldAlert } from 'lucide-react';

/**
 * MemberSuspendModal
 * Single Responsibility: Modal for suspending, blocking, or reactivating a member account.
 */
export default function MemberSuspendModal({ member, onClose, onSubmit }) {
  const [action, setAction] = useState('suspend');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!member) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit(action, reason);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <ShieldAlert size={20} className="text-amber-500" />
            <span>Manage Member Status</span>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
            <X size={18} />
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Target member: <strong className="text-slate-800 dark:text-slate-200">{member.name}</strong> ({member.email})
        </p>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Select Action</label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-semibold"
            >
              <option value="suspend">Suspend Account (Temporary)</option>
              <option value="block">Block Account (Permanent)</option>
              <option value="activate">Activate / Unblock Account</option>
            </select>
          </div>

          {action !== 'activate' && (
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Reason for Suspension/Block</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Overdue fines exceeding limit / Lost card report..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
                rows={3}
              />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-50 ${action === 'activate' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'}`}
          >
            {isSubmitting ? 'Updating...' : `Confirm ${action.charAt(0).toUpperCase() + action.slice(1)}`}
          </button>
        </div>
      </form>
    </div>
  );
}
