'use client';
import React from 'react';
import { ShoppingBag, Save, ShieldAlert, IndianRupee, Calendar, FileText } from 'lucide-react';

/**
 * ErpSettingsTab
 * Simple, clean, and essential ERP, Procurement & Budget settings.
 */
export default function ErpSettingsTab({ form, onChange, onSubmit, isSaving }) {
  const currency = form.currency || 'INR';
  const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹';

  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-3xl min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <ShoppingBag className="text-teal-600 dark:text-teal-400" size={18} />
            ERP & Budget Settings
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure fiscal calendar, purchase order approval limits, tax rates, and budget overrun rules.
          </p>
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50 shrink-0"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {/* Fiscal & Approval Limits */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            Financial & Order Limits
          </h4>
          {form.currentFiscalYear && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/20 text-teal-600 dark:text-teal-400">
              Active Fiscal Period: {form.currentFiscalYear}
            </span>
          )}
        </div>

        {/* Live Budget Telemetry Cards */}
        {(form.annualBudget > 0 || form.committedAmount > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Annual Budget</p>
              <p className="text-sm font-extrabold text-slate-900 dark:text-white font-mono mt-0.5">
                {currencySymbol}{(Number(form.annualBudget) || 0).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Committed POs</p>
              <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400 font-mono mt-0.5">
                {currencySymbol}{(Number(form.committedAmount) || 0).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase">Available Funds</p>
              <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                {currencySymbol}{(Number(form.availableAmount) || 0).toLocaleString()}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Annual Fiscal Budget */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Annual Allocation ({currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              step="10000"
              value={form.annualBudget ?? form.totalBudget ?? 0}
              onChange={(e) => {
                const val = parseFloat(e.target.value) || 0;
                onChange({ annualBudget: val, totalBudget: val });
              }}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono font-bold"
            />
            <span className="text-[10px] text-slate-400">Total institutional fiscal budget</span>
          </div>

          {/* Fiscal Year Start */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Fiscal Year Start Month
            </label>
            <select
              value={form.fiscalYearStart || 'April'}
              onChange={(e) => onChange({ fiscalYearStart: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white cursor-pointer font-medium"
            >
              <option value="January">January (Calendar Year)</option>
              <option value="April">April (Standard Fiscal Year)</option>
              <option value="July">July</option>
              <option value="October">October</option>
            </select>
            <span className="text-[10px] text-slate-400">Cycle start for fiscal tracking</span>
          </div>

          {/* PO Approval Threshold */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Admin Sign-off ({currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              step="1000"
              value={form.poApprovalThreshold ?? 50000}
              onChange={(e) => onChange({ poApprovalThreshold: parseFloat(e.target.value) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono font-bold"
            />
            <span className="text-[10px] text-slate-400">POs above require Admin approval</span>
          </div>

          {/* Default Tax Rate */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              Default Tax / GST Rate (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              value={form.defaultTaxRate ?? 18}
              onChange={(e) => onChange({ defaultTaxRate: parseFloat(e.target.value) || 0 })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono font-bold"
            />
            <span className="text-[10px] text-slate-400">Applied on purchase orders</span>
          </div>
        </div>
      </div>

      {/* Budget Protection & Controls */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
          Budget Protection & Vendor Policy
        </h4>

        <div className="space-y-3">
          {/* Strict Budget Blocker */}
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-xs">Prevent Budget Overspending</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Automatically block creating purchase orders if the order amount exceeds the category budget
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer ml-4 shrink-0">
              <input
                type="checkbox"
                checked={Boolean(form.strictBudgetLock)}
                onChange={(e) => onChange({ strictBudgetLock: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
            </label>
          </div>

          {/* Auto-Encumber */}
          <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]">
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-xs">Hold Budget Funds on PO Approval</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Immediately reserve and lock funds in the allocated budget as soon as a purchase order is approved
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer ml-4 shrink-0">
              <input
                type="checkbox"
                checked={Boolean(form.autoEncumberFunds)}
                onChange={(e) => onChange({ autoEncumberFunds: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
            </label>
          </div>

          {/* Vendor Terms */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] gap-3">
            <div>
              <p className="font-bold text-slate-900 dark:text-white text-xs">Default Vendor Payment Terms</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Default invoice due schedule assigned to publishers and vendors
              </p>
            </div>
            <select
              value={form.defaultPaymentTerms || 'NET_30'}
              onChange={(e) => onChange({ defaultPaymentTerms: e.target.value })}
              className="p-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111a30] text-slate-900 dark:text-white cursor-pointer font-medium"
            >
              <option value="IMMEDIATE">Immediate on Delivery (COD)</option>
              <option value="NET_15">Net 15 Days</option>
              <option value="NET_30">Net 30 Days (Standard)</option>
              <option value="NET_60">Net 60 Days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
