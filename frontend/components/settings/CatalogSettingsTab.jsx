'use client';
import React from 'react';
import { Barcode, Save, CheckCircle2 } from 'lucide-react';

/**
 * CatalogSettingsTab
 * Single Responsibility: Form controls for barcode prefixing, automated accession number generation, and catalog defaults.
 */
export default function CatalogSettingsTab({ form, onChange, onSubmit, isSaving }) {
  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-2xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Barcode className="text-purple-600 dark:text-purple-400" size={18} />
          Barcode Generation & Catalog Policy
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure automated barcode assigning algorithms, accession tag prefixes, and physical copy serialization rules.
        </p>
      </div>

      <div className="space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            Barcode Tag Prefix
          </label>
          <input
            type="text"
            value={form.barcodePrefix || 'LIB'}
            onChange={(e) => onChange({ barcodePrefix: e.target.value.toUpperCase() })}
            placeholder="LIB"
            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-mono uppercase"
          />
          <span className="text-[10px] text-slate-400">
            Preview format: <strong className="font-mono text-purple-600 dark:text-purple-400">{form.barcodePrefix || 'LIB'}-2026-0001</strong>
          </span>
        </div>

        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800">
          <div>
            <p className="font-bold text-slate-900 dark:text-white">Auto-Generate Unique Barcodes</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Automatically assign randomized unique barcode tags upon copy intake or bulk CSV catalog imports
            </p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(form.autoGenerateBarcode)}
            onChange={(e) => onChange({ autoGenerateBarcode: e.target.checked })}
            className="w-4 h-4 text-purple-600 rounded cursor-pointer"
          />
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Barcode Policy'}
        </button>
      </div>
    </form>
  );
}
