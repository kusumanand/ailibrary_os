'use client';
import React from 'react';
import { IndianRupee, Eye } from 'lucide-react';

export default function MemberFinesTab({
  finesData = { fines: [], payments: [] },
  setShowPayModal,
  setSelectedReceipt
}) {
  return (
    <div className="space-y-6">
      {/* Outstanding Fines Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Outstanding Fines & Overdue Penalties</h3>
            <p className="text-xs text-slate-500 mt-0.5">Pay outstanding fines using your library wallet or instant mock payment gateway</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
              <tr>
                <th className="px-4 py-3">Book & Charge Details</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Total Fine</th>
                <th className="px-4 py-3">Paid / Waived</th>
                <th className="px-4 py-3">Balance Due</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {finesData.fines.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-slate-400">🎉 No unpaid fines! You have a completely clean record.</td></tr>
              ) : (
                finesData.fines.map((f) => {
                  const fineType = f.fineType || 'overdue';
                  const waived = parseFloat(f.waivedAmount || 0);
                  const isWaived = f.fineStatus === 'waived' || (waived > 0 && parseFloat(f.unpaidAmount) === 0);

                  const typeStyles = {
                    damaged: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
                    lost: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20',
                    overdue: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20',
                    other: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20'
                  };

                  return (
                    <tr key={f.circulationId}>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">{f.title}</div>
                        {(f.damageReason || f.remarks) && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 max-w-xs truncate" title={f.damageReason || f.remarks}>
                            {f.damageReason ? `Damage: ${f.damageReason}` : f.remarks}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${typeStyles[fineType] || typeStyles.overdue}`}>
                          {fineType}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono">₹{parseFloat(f.fineAmount).toFixed(2)}</td>
                      <td className="px-4 py-3 font-mono">
                        <div className="text-emerald-600">₹{parseFloat(f.finePaid || 0).toFixed(2)}</div>
                        {waived > 0 && (
                          <div className="text-[10px] text-purple-600 dark:text-purple-400">Waived: ₹{waived.toFixed(2)}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-rose-600">₹{parseFloat(f.unpaidAmount).toFixed(2)}</td>
                      <td className="px-4 py-3">
                        {isWaived ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-600 border border-purple-500/20 uppercase">Waived</span>
                        ) : parseFloat(f.unpaidAmount) === 0 ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 uppercase">Paid</span>
                        ) : parseFloat(f.finePaid) > 0 ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20 uppercase">Partial</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-600 border border-rose-500/20 uppercase">Pending</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {parseFloat(f.unpaidAmount) > 0 ? (
                          <button
                            onClick={() => setShowPayModal(f)}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 flex items-center gap-1 inline-flex shadow-xs cursor-pointer transition-all"
                          >
                            <IndianRupee size={13} /> Pay ₹{parseFloat(f.unpaidAmount).toFixed(2)}
                          </button>
                        ) : (
                          <span className="text-emerald-600 font-bold text-[11px]">Settled</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Receipts Ledger */}
      <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Payment Transaction History & Invoices</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
              <tr>
                <th className="px-4 py-3">Receipt Number</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(finesData.payments || []).length === 0 ? (
                <tr><td colSpan={6} className="py-6 text-center text-slate-400">No payment receipts recorded yet.</td></tr>
              ) : (
                finesData.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">{p.receiptNumber}</td>
                    <td className="px-4 py-3 text-slate-500">{new Date(p.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">₹{parseFloat(p.amount).toFixed(2)}</td>
                    <td className="px-4 py-3 capitalize font-semibold">{p.paymentMethod.replace('_', ' ')}</td>
                    <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">{p.status}</span></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedReceipt(p)}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center gap-1 inline-flex"
                      >
                        <Eye size={12} /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
