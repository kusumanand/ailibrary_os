import React from 'react';
import { QrCode } from 'lucide-react';

/**
 * MemberCardModal
 * Single Responsibility: Renders printable/viewable digital library card pass with QR code.
 */
export default function MemberCardModal({ member, activeTenant, onClose }) {
  if (!member) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-sm bg-white dark:bg-[#0b1120] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-white/10 shadow-2xl text-center space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar my-auto">
        <div className="bg-gradient-to-br from-purple-600 via-indigo-700 to-indigo-900 rounded-2xl p-5 sm:p-6 border border-indigo-400/30 text-white shadow-xl">
          <div className="text-[10px] uppercase font-mono font-bold tracking-widest text-cyan-300">
            {activeTenant?.name || 'AI Library OS'}
          </div>
          <div className="text-xl font-extrabold mt-2 leading-tight">{member.name}</div>
          <div className="text-xs text-indigo-200 mt-0.5">{member.membershipPlan || 'Standard Member Pass'}</div>

          <div className="bg-white p-3 rounded-2xl w-[140px] h-[140px] mx-auto my-4 flex items-center justify-center shadow-lg">
            <QrCode size={110} className="text-slate-950" />
          </div>
          <code className="text-xs font-mono tracking-widest bg-black/30 px-3 py-1 rounded-full border border-white/20">
            {member.cardBarcode || member.cardNumber}
          </code>
        </div>

        <button
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          onClick={onClose}
        >
          Close Digital Card
        </button>
      </div>
    </div>
  );
}
