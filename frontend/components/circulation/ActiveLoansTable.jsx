import React from 'react';
import { Calendar } from 'lucide-react';

/**
 * ActiveLoansTable
 * Single Responsibility: Renders active circulation loans and item actions (return, renew, pay fine).
 */
export default function ActiveLoansTable({
  loans = [],
  onReturn,
  onRenew,
  onPayFine
}) {
  return (
    <div className="glass-card p-6">
      <div className="overflow-x-auto min-w-0 custom-scrollbar">
        <table className="custom-table min-w-[900px] w-full">
          <thead>
            <tr>
              <th>Issued Book Title</th>
              <th>Barcode</th>
              <th>Member Name</th>
              <th>Branch</th>
              <th>Issue Date</th>
              <th>Smart Due Date</th>
              <th>Fine Balance</th>
              <th>Status</th>
              <th className="text-right">Kiosk Actions</th>
            </tr>
          </thead>
          <tbody>
            {loans.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-xs text-slate-400">
                  No active loan records currently logged.
                </td>
              </tr>
            ) : (
              loans.map((item) => (
                <tr key={item.id}>
                  <td className="font-bold text-slate-900 dark:text-white max-w-[200px] truncate">{item.bookTitle}</td>
                  <td>
                    <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 whitespace-nowrap">
                      {item.barcode}
                    </code>
                  </td>
                  <td className="whitespace-nowrap">{item.memberName}</td>
                  <td className="whitespace-nowrap">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                      🏢 {item.issueBranchName || item.branchName || 'Main Branch'}
                    </span>
                  </td>
                  <td className="text-slate-500 text-xs whitespace-nowrap">{item.issueDate ? new Date(item.issueDate).toLocaleDateString() : ''}</td>
                  <td>
                    <span className={`flex items-center gap-1 font-semibold text-xs whitespace-nowrap ${item.status === 'overdue' ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      <Calendar size={14} className="shrink-0" /> {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : ''}
                    </span>
                  </td>
                  <td className="whitespace-nowrap">
                    {parseFloat(item.accruedFine) > 0 ? (
                      <span className="text-rose-500 font-extrabold text-xs">₹{parseFloat(item.accruedFine).toFixed(2)}</span>
                    ) : (
                      <span className="text-slate-400 text-xs">₹0.00</span>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${item.status === 'overdue' ? 'badge-danger' : item.status === 'returned' ? 'badge-basic' : 'badge-standard'}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {item.status !== 'returned' && (
                        <button className="btn btn-emerald text-xs px-2.5 py-1 rounded-lg" onClick={() => onReturn(item)}>
                          Return
                        </button>
                      )}
                      {item.status !== 'returned' && (
                        <button className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg" onClick={() => onRenew(item)}>
                          Renew
                        </button>
                      )}
                      {parseFloat(item.accruedFine) > 0 && (
                        <button className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg text-amber-600 dark:text-amber-400" onClick={() => onPayFine(item.id)}>
                          Pay Fine
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
