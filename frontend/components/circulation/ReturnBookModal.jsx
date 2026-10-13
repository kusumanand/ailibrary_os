'use client';
import React, { useState } from 'react';
import { X, CheckCircle2, AlertTriangle, AlertOctagon, Sparkles } from 'lucide-react';

/**
 * ReturnBookModal
 * Handles book return with Good, Damaged, and Lost conditions, calculating damages and replacement charges.
 */
export default function ReturnBookModal({
  record,
  onClose,
  onSubmit,
  isProcessing = false
}) {
  const [returnStatus, setReturnStatus] = useState('good'); // 'good' | 'damaged' | 'lost'
  const [damageReason, setDamageReason] = useState('Torn / missing pages');
  const [customDamageReason, setCustomDamageReason] = useState('');
  const [damageFine, setDamageFine] = useState('50.00');
  const [replacementCharge, setReplacementCharge] = useState('100.00');
  const [remarks, setRemarks] = useState('');

  if (!record) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalReason = damageReason === 'Other' ? (customDamageReason || 'Other damage') : damageReason;
    onSubmit({
      circulationId: record.id,
      returnStatus: returnStatus === 'good' ? 'returned' : returnStatus,
      damageReason: returnStatus === 'damaged' ? finalReason : undefined,
      damageFine: returnStatus === 'damaged' ? parseFloat(damageFine || 0) : (returnStatus === 'lost' ? parseFloat(replacementCharge || 0) : 0),
      remarks: remarks || undefined
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Process Book Return</h3>
            <p className="text-xs text-slate-500">Item: {record.bookTitle} ({record.barcode})</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {/* Member & Loan Summary Banner */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Borrower:</span>
              <span className="font-bold text-slate-900 dark:text-white">{record.memberName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Due Date:</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">{record.dueDate ? new Date(record.dueDate).toLocaleDateString() : 'N/A'}</span>
            </div>
            {parseFloat(record.accruedFine || 0) > 0 && (
              <div className="flex justify-between text-rose-500 font-bold">
                <span>Overdue Fine:</span>
                <span>₹{parseFloat(record.accruedFine).toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* Condition Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Select Return Physical Condition
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setReturnStatus('good')}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                  returnStatus === 'good'
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-bold ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400'
                }`}
              >
                <CheckCircle2 size={16} className={returnStatus === 'good' ? 'text-emerald-600' : 'text-slate-400'} />
                <span className="text-xs">Good / Normal</span>
                <span className="text-[10px] text-slate-400 font-normal">Ready for re-issue</span>
              </button>

              <button
                type="button"
                onClick={() => setReturnStatus('damaged')}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                  returnStatus === 'damaged'
                    ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 font-bold ring-2 ring-amber-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400'
                }`}
              >
                <AlertTriangle size={16} className={returnStatus === 'damaged' ? 'text-amber-600' : 'text-slate-400'} />
                <span className="text-xs">Damaged</span>
                <span className="text-[10px] text-slate-400 font-normal">Needs repair / fee</span>
              </button>

              <button
                type="button"
                onClick={() => setReturnStatus('lost')}
                className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition ${
                  returnStatus === 'lost'
                    ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 font-bold ring-2 ring-rose-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400'
                }`}
              >
                <AlertOctagon size={16} className={returnStatus === 'lost' ? 'text-rose-600' : 'text-slate-400'} />
                <span className="text-xs">Lost Copy</span>
                <span className="text-[10px] text-slate-400 font-normal">Replacement fee</span>
              </button>
            </div>
          </div>

          {/* Damaged Book Options */}
          {returnStatus === 'damaged' && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  Damage Reason / Description
                </label>
                <select
                  value={damageReason}
                  onChange={(e) => setDamageReason(e.target.value)}
                  className="w-full text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200"
                >
                  <option value="Torn / missing pages">Torn / missing pages</option>
                  <option value="Water / liquid spillage">Water / liquid spillage</option>
                  <option value="Cover / spine broken">Cover / spine broken</option>
                  <option value="Heavy pen marks / writing">Heavy pen marks / writing</option>
                  <option value="Barcode / tag damaged">Barcode / tag damaged</option>
                  <option value="Other">Other damage (specify below)</option>
                </select>
                {damageReason === 'Other' && (
                  <input
                    type="text"
                    placeholder="Describe physical damage..."
                    value={customDamageReason}
                    onChange={(e) => setCustomDamageReason(e.target.value)}
                    className="w-full mt-1.5 text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200"
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-amber-900 dark:text-amber-200 flex justify-between">
                  <span>Damage Charge / Fine (₹)</span>
                  <span className="text-[11px] font-normal text-slate-500">Will be billed to member</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={damageFine}
                  onChange={(e) => setDamageFine(e.target.value)}
                  className="w-full text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200 font-bold"
                />
              </div>

              <p className="text-[11px] text-amber-700 dark:text-amber-300/80">
                ℹ️ Physical copy #{record.barcode} will be marked as <strong className="font-bold">DAMAGED</strong> and blocked from checkout until repaired.
              </p>
            </div>
          )}

          {/* Lost Book Options */}
          {returnStatus === 'lost' && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-rose-900 dark:text-rose-200 flex justify-between">
                  <span>Replacement Fine / Book Cost (₹)</span>
                  <span className="text-[11px] font-normal text-slate-500">Book acquisition fee</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={replacementCharge}
                  onChange={(e) => setReplacementCharge(e.target.value)}
                  className="w-full text-xs rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200 font-bold"
                />
              </div>

              <p className="text-[11px] text-rose-700 dark:text-rose-300/80">
                ℹ️ The loan and physical copy #{record.barcode} will be marked as <strong className="font-bold">LOST</strong> and removed from circulation.
              </p>
            </div>
          )}

          {/* Remarks */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Staff Remarks / Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Return inspected by counter staff..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200"
            />
          </div>

          {/* Action Footer */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className={`px-5 py-2 rounded-xl text-xs font-bold text-white transition ${
                returnStatus === 'damaged'
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : returnStatus === 'lost'
                  ? 'bg-rose-600 hover:bg-rose-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {isProcessing ? 'Processing Return...' : `Confirm Return (${returnStatus.toUpperCase()})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
