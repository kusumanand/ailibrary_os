import React from 'react';

/**
 * OverdueLoansTable
 * Single Responsibility: Renders overdue circulation items requiring action.
 */
export default function OverdueLoansTable({
  overdueLoans = [],
  onSendReminder,
  onReturn,
  onPayFine
}) {
  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Overdue Loans Requiring Action</h3>
        <span className="badge badge-danger text-xs font-bold">{overdueLoans.length} Overdue Items</span>
      </div>
      <div className="overflow-x-auto min-w-0 custom-scrollbar">
        <table className="custom-table min-w-[850px] w-full">
          <thead>
            <tr>
              <th>Book Title</th>
              <th>Barcode</th>
              <th>Member Name</th>
              <th>Branch</th>
              <th>Due Date</th>
              <th>Accrued Fine</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {overdueLoans.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                  No loans are currently overdue. Excellent!
                </td>
              </tr>
            ) : (
              overdueLoans.map((item) => (
                <tr key={item.id}>
                  <td className="font-bold text-slate-900 dark:text-white max-w-[200px] truncate">{item.bookTitle}</td>
                  <td>
                    <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10">
                      {item.barcode}
                    </code>
                  </td>
                  <td>{item.memberName}</td>
                  <td>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                      🏢 {item.branchName || 'Main Branch'}
                    </span>
                  </td>
                  <td className="text-rose-500 font-bold text-xs">{item.dueDate ? new Date(item.dueDate).toLocaleDateString() : ''}</td>
                  <td className="text-rose-500 font-extrabold text-xs">₹{parseFloat(item.accruedFine || 0).toFixed(2)}</td>
                  <td>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg" onClick={() => onSendReminder(item)}>
                        Send Reminder
                      </button>
                      <button className="btn btn-emerald text-xs px-2.5 py-1 rounded-lg" onClick={() => onReturn(item)}>
                        Return
                      </button>
                      <button className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg text-amber-500" onClick={() => onPayFine(item.id)}>
                        Collect Fine
                      </button>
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
