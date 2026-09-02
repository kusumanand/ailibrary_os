import React from 'react';
import { ShieldAlert, X } from 'lucide-react';

/**
 * KioskStaffOverrideModal
 * Single Responsibility: Staff credentials authentication modal to override kiosk limits or resolve issues.
 */
export default function KioskStaffOverrideModal({
  isOpen,
  onClose,
  staffError,
  staffEmail,
  setStaffEmail,
  staffPassword,
  setStaffPassword,
  isStaffSubmitting,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-[#111827] border border-amber-500/40 rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
            <ShieldAlert size={18} /> Staff Override Authorization
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {staffError && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-semibold">
            {staffError}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Staff Email *</label>
            <input
              type="email"
              required
              placeholder="librarian@demo-library.com"
              className="w-full px-3 py-2 rounded-xl bg-[#0a0f1d] border border-white/10 text-white text-xs"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Password / Security PIN *</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-xl bg-[#0a0f1d] border border-white/10 text-white text-xs"
              value={staffPassword}
              onChange={(e) => setStaffPassword(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isStaffSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white"
            >
              Authorize
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
