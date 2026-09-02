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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0f172a] border border-purple-500/40 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-center">
        <div className="flex items-center justify-between pb-2">
          <span className="badge badge-purple text-[10px] uppercase font-bold">
            {passData.tenantName || 'Library Pass'}
          </span>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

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

        <button
          onClick={() => window.print()}
          className="btn btn-secondary text-xs rounded-xl w-full flex items-center justify-center gap-1.5"
        >
          <Printer size={14} /> Print Visitor Badge
        </button>
      </div>
    </div>
  );
}
