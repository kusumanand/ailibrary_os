'use client';
import React, { useState } from 'react';
import { AlertTriangle, X, ShieldAlert, IndianRupee, Wrench, FileText } from 'lucide-react';

export default function MarkDamagedModal({
  record,
  onClose,
  onSubmit,
  isProcessing = false
}) {
  const [damageFine, setDamageFine] = useState('50.00');
  const [damageReason, setDamageReason] = useState('torn_pages');
  const [customReason, setCustomReason] = useState('');
  const [condition, setCondition] = useState('damaged'); // 'damaged' | 'in_repair' | 'poor'
  const [remarks, setRemarks] = useState('');

  if (!record) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const reasonLabel = damageReason === 'custom' ? customReason : (
      damageReason === 'torn_pages' ? 'Torn or missing pages' :
      damageReason === 'water_damage' ? 'Water / Liquid damage' :
      damageReason === 'broken_spine' ? 'Broken spine or binding' :
      damageReason === 'cover_damage' ? 'Severe cover damage / defaced' :
      damageReason === 'marked_written' ? 'Excessive pen/highlighter markings' :
      'Physical wear and tear'
    );

    onSubmit?.({
      circulationId: record.id,
      damageFine: parseFloat(damageFine) || 0,
      damageReason: reasonLabel,
      condition,
      remarks: remarks.trim()
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="glass-card w-full max-w-lg p-6 bg-white dark:bg-[#0d1526] border border-amber-500/30 rounded-2xl shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto custom-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Mark Book as Damaged
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Assess copy condition, apply damage penalty &amp; update inventory
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Book & Member Info Card */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Book Title:</span>
            <strong className="font-bold text-slate-900 dark:text-white text-right max-w-[240px] truncate">
              {record.bookTitle || record.title || 'Unknown Title'}
            </strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Barcode / Copy:</span>
            <code className="font-mono font-bold text-slate-800 dark:text-slate-200 bg-slate-200/60 dark:bg-white/10 px-1.5 py-0.5 rounded text-[11px]">
              {record.barcode || 'N/A'}
            </code>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Borrower:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {record.memberName || 'Library Patron'}
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Damage Reason Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Damage Category / Description
            </label>
            <select
              value={damageReason}
              onChange={(e) => setDamageReason(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-medium outline-none focus:border-amber-500 transition"
            >
              <option value="torn_pages">📄 Torn or Missing Pages</option>
              <option value="water_damage">💧 Water / Liquid Damage</option>
              <option value="broken_spine">📖 Broken Spine / Loose Binding</option>
              <option value="cover_damage">🛡️ Cover Damage / Defaced</option>
              <option value="marked_written">✏️ Excessive Markings / Highlights</option>
              <option value="custom">✍️ Other / Custom Damage Notes</option>
            </select>
          </div>

          {damageReason === 'custom' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Custom Damage Details
              </label>
              <input
                type="text"
                required
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Describe physical damage condition..."
                className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-amber-500 transition"
              />
            </div>
          )}

          {/* Copy Condition Transition */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Set Physical Copy State
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'damaged', label: 'Damaged (Lock)', desc: 'Cannot be borrowed' },
                { id: 'in_repair', label: 'In Repair', desc: 'Sent to bindery' },
                { id: 'poor', label: 'Poor (Circulate)', desc: 'Minor damage' }
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCondition(c.id)}
                  className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                    condition === c.id
                      ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <div className="text-xs">{c.label}</div>
                  <div className="text-[10px] text-slate-400 font-normal">{c.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Damage Fine Amount (in ₹) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Damage Penalty / Repair Fine (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">
                ₹
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                max="5000"
                value={damageFine}
                onChange={(e) => setDamageFine(e.target.value)}
                className="w-full text-xs pl-7 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold outline-none focus:border-amber-500 transition"
                placeholder="0.00"
              />
            </div>
            <p className="text-[10px] text-slate-400">
              Set to ₹0 if no fine is to be levied for minor wear.
            </p>
          </div>

          {/* Additional Remarks */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Staff Audit Remarks
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Back cover torn on page 42, member acknowledged condition..."
              className="w-full text-xs p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-none focus:border-amber-500 transition resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="btn btn-secondary text-xs px-4 py-2 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="btn btn-primary bg-amber-600 hover:bg-amber-700 border-amber-600 text-white text-xs px-4 py-2 rounded-xl font-bold flex items-center gap-1.5"
            >
              <AlertTriangle size={14} />
              <span>{isProcessing ? 'Recording...' : 'Confirm Damaged Book'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
