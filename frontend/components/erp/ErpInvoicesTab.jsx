import React from 'react';

/**
 * ErpInvoicesTab
 * Single Responsibility: Invoices and 3-Way Match Verification table.
 */
export default function ErpInvoicesTab({ invoices = [], formatCurrency }) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
        Invoices & 3-Way Match Verification
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Invoice Number</th>
              <th className="px-4 py-3">Vendor</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Payment Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <td className="px-4 py-3 font-mono font-bold text-purple-600">{inv.invoiceNumber}</td>
                <td className="px-4 py-3 font-bold">{inv.vendor}</td>
                <td className="px-4 py-3 font-mono font-bold">{formatCurrency(inv.amount)}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">
                    {inv.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-600 uppercase">
                    {inv.paymentStatus}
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
