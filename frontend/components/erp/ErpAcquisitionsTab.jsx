import React from 'react';
import { Plus } from 'lucide-react';

/**
 * ErpAcquisitionsTab
 * Single Responsibility: Staff Acquisition Requests Queue with status and request submission action.
 */
export default function ErpAcquisitionsTab({ acquisitions = [], formatCurrency, onOpenAcqModal }) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Staff Acquisition Requests Queue
        </h3>
        <button
          onClick={onOpenAcqModal}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"
        >
          <Plus size={14} /> Request Material
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Author</th>
              <th className="px-4 py-3">Qty</th>
              <th className="px-4 py-3">Est Unit Cost</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {acquisitions.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{a.title}</td>
                <td className="px-4 py-3 text-slate-500">{a.author || 'N/A'}</td>
                <td className="px-4 py-3 font-bold">{a.quantity}</td>
                <td className="px-4 py-3 font-mono font-bold">{formatCurrency(a.estimatedUnitCost)}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-600 uppercase">
                    {a.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
