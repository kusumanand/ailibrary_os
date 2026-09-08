import React, { useState } from 'react';
import { X, CreditCard } from 'lucide-react';

/**
 * MemberReplaceCardModal
 * Single Responsibility: Modal for issuing a replacement library card and logging reason.
 */
export default function MemberReplaceCardModal({ member, onClose, onSubmit }) {
  const [reason, setReason] = useState('Lost Card');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!member) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit(reason);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Modal Header */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
            <CreditCard size={20} className="text-cyan-500" />
            <span>Issue Replacement Library Card</span>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="replace-card-form" onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          <p className="text-xs text-slate-500">
            Current Card for <strong className="text-slate-800 dark:text-slate-200">{member.name}</strong>:
            <code className="ml-1 font-mono text-cyan-600 font-bold">{member.cardBarcode || member.cardNumber}</code>
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Replacement Reason</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-semibold"
              >
                <option value="Lost Card">Lost Card</option>
                <option value="Damaged Card / Scratched Barcode">Damaged Card / Scratched Barcode</option>
                <option value="Card Upgrade">Card Upgrade</option>
                <option value="Administrative Reissue">Administrative Reissue</option>
              </select>
            </div>
          </div>
        </form>

        {/* Action Footer */}
        <div className="flex justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="replace-card-form"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-50 transition shadow-sm"
          >
            {isSubmitting ? 'Generating...' : 'Issue New Card'}
          </button>
        </div>
      </div>
    </div>
  );
}
