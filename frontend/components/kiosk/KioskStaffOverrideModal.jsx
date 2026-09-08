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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-sm max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-[#111827] border border-amber-500/40 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
            <ShieldAlert size={18} /> Staff Override Authorization
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="kiosk-override-form" onSubmit={onSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4">
          {staffError && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-semibold">
              {staffError}
            </div>
          )}

          <div className="space-y-3">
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
          </div>
        </form>

        {/* Fixed Footer */}
        <div className="px-6 py-4 flex justify-end gap-2 border-t border-white/10 bg-[#0a0f1d]/60 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 text-slate-300 hover:bg-white/20 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="kiosk-override-form"
            disabled={isStaffSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white transition disabled:opacity-50 shadow-md"
          >
            Authorize
          </button>
        </div>
      </div>
    </div>
  );
}
