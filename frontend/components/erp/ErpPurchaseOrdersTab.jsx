import React from 'react';
import { Plus } from 'lucide-react';

/**
 * ErpPurchaseOrdersTab
 * Single Responsibility: Purchase Orders Registry table with budget tracking and drafting actions.
 */
export default function ErpPurchaseOrdersTab({ purchaseOrders = [], formatCurrency, onOpenPoModal }) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Purchase Orders Registry
        </h3>
        <button
          onClick={onOpenPoModal}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"
        >
          <Plus size={14} /> Create Purchase Order
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
            <tr>
              <th className="px-4 py-3">PO Number</th>
              <th className="px-4 py-3">Vendor / Publisher</th>
              <th className="px-4 py-3">Items Description</th>
              <th className="px-4 py-3">Linked Budget</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {purchaseOrders.map((po) => (
              <tr key={po.id}>
                <td className="px-4 py-3 font-mono font-bold text-purple-600 dark:text-purple-400">{po.poNumber}</td>
                <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{po.vendor}</td>
                <td className="px-4 py-3 text-slate-500">{po.items}</td>
                <td className="px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">
                  {po.budgetName || 'General Acquisition'}
                </td>
                <td className="px-4 py-3 font-mono font-bold">{formatCurrency(po.amount)}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">
                    {po.status || 'approved'}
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
