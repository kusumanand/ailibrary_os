'use client';
import React from 'react';
import { ShoppingBag, Save, DollarSign, FileText } from 'lucide-react';

/**
 * ErpSettingsTab
 * Single Responsibility: Form controls for ERP financial year, PO approval thresholds, tax rates, budget locks, and payment terms.
 */
export default function ErpSettingsTab({ form, onChange, onSubmit, isSaving }) {
  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-3xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <ShoppingBag className="text-teal-600 dark:text-teal-400" size={18} />
          ERP, Procurement & Budget Governance Rules
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure financial calendar, purchase order sign-off thresholds, automated budget encumbrance, and vendor payment terms.
        </p>
      </div>

      {/* Financial & Cycle Controls */}
      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Fiscal & Tax Configuration</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Fiscal Year Start Month</label>
            <select
              value={form.fiscalYearStart || 'April'}
              onChange={(e) => onChange({ fiscalYearStart: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white cursor-pointer"
            >
              <option value="January">January (Calendar Year)</option>
              <option value="April">April (Standard Fiscal Year)</option>
              <option value="July">July (Mid-Year Cycle)</option>
              <option value="October">October (Q4 Cycle)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">PO Approval Threshold ({form.currency || 'INR'})</label>
            <input
              type="number"
              min="0"
              step="1000"
              value={form.poApprovalThreshold ?? 50000}
              onChange={(e) => onChange({ poApprovalThreshold: parseFloat(e.target.value) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Requires Admin sign-off</span>
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Default Tax Rate (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={form.defaultTaxRate ?? 18}
              onChange={(e) => onChange({ defaultTaxRate: parseFloat(e.target.value) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
            <span className="text-[10px] text-slate-400">Applied on Purchase Orders</span>
          </div>
        </div>
      </div>

      {/* Commitment & Vendor Controls */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Budget Commitment & Procurement Controls</h4>
        {[
          { field: 'strictBudgetLock', label: 'Strict Category Budget Overrun Blocker', desc: 'Blocks PO generation automatically if purchase amount exceeds the real-time available budget in the designated allocation pool' },
          { field: 'autoEncumberFunds', label: 'Auto-Encumber Committed Funds on PO Approval', desc: 'Instantly transitions draft PO sums into committed budget status to prevent duplicate fiscal overspending' }
        ].map(row => (
          <div key={row.field} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-xs">{row.label}</p>
              <p className="text-[10px] text-slate-400">{row.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(form[row.field])}
              onChange={(e) => onChange({ [row.field]: e.target.checked })}
              className="w-4 h-4 rounded text-teal-600 cursor-pointer"
            />
          </div>
        ))}
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
          <div>
            <p className="font-bold text-slate-900 dark:text-white text-xs">Standard Vendor Payment Terms</p>
            <p className="text-[10px] text-slate-400">Default invoice payment schedule assigned to new vendors</p>
          </div>
          <select
            value={form.defaultPaymentTerms || 'NET_30'}
            onChange={(e) => onChange({ defaultPaymentTerms: e.target.value })}
            className="p-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white cursor-pointer"
          >
            <option value="IMMEDIATE">Immediate on Receipt</option>
            <option value="NET_15">Net 15 Days</option>
            <option value="NET_30">Net 30 Days (Standard)</option>
            <option value="NET_60">Net 60 Days</option>
          </select>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Procurement Settings'}
        </button>
      </div>
    </form>
  );
}
