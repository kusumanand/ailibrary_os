import React from 'react';
import { Truck } from 'lucide-react';

/**
 * ErpReceivingTab
 * Single Responsibility: Goods Receiving & intake workflow description and trigger.
 */
export default function ErpReceivingTab({ onOpenReceivingModal }) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Goods Receiving & Intake
        </h3>
        <button
          onClick={onOpenReceivingModal}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"
        >
          <Truck size={14} /> Intake Shipment
        </button>
      </div>
      <p className="text-xs text-slate-500">
        Scan delivery receipts and automatically generate accession barcode copies in live inventory.
      </p>
    </div>
  );
}
