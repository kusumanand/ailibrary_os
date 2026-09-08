import React from 'react';
import { QrCode, Printer, X } from 'lucide-react';

/**
 * GuestPassModal
 * Single Responsibility: Modal displaying printable QR visitor pass and credentials.
 */
export default function GuestPassModal({
  isOpen,
  passData,
  onClose
}) {
  if (!isOpen || !passData) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-sm max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#0f172a] border border-purple-500/40 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden text-center">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <span className="badge badge-purple text-[10px] uppercase font-bold">
            {passData.tenantName || 'Library Pass'}
          </span>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Pass Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4">
          <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-500/30 space-y-3">
            <div className="text-2xl font-black font-mono text-purple-600 dark:text-purple-300 tracking-wider">
              {passData.guestCode}
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-white">{passData.fullName}</div>
            <div className="text-xs text-slate-500 capitalize">{passData.guestType} • {passData.branchName}</div>

            {/* QR Code Graphic */}
            <div className="w-36 h-36 mx-auto bg-white p-3 rounded-2xl shadow-inner border border-slate-200 flex flex-col items-center justify-center">
              <QrCode size={100} className="text-purple-950" />
              <span className="text-[8px] font-mono text-slate-500 mt-1">SCAN AT ENTRANCE</span>
            </div>

            <div className="text-[10px] text-slate-400">
              Valid Until: {new Date(passData.validUntil).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070d19]/60 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn btn-secondary text-xs rounded-xl w-full flex items-center justify-center gap-1.5"
          >
            <Printer size={14} /> Print Visitor Badge
          </button>
        </div>
      </div>
    </div>
  );
}
