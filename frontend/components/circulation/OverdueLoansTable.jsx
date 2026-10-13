import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  IndianRupee,
  AlertTriangle,
  MoreHorizontal,
  AlertOctagon,
  ShieldAlert
} from 'lucide-react';

/**
 * OverdueLoansTable
 * Single Responsibility: Renders overdue circulation items requiring action with clean, unified transaction actions.
 */
export default function OverdueLoansTable({
  overdueLoans = [],
  isLoading = false,
  onSendReminder,
  onReturn,
  onAssessFine,
  onPayFine,
  onWaiveFine
}) {
  const [openDropdownId, setOpenDropdownId] = useState(null);

  // Close dropdown on outside click
  React.useEffect(() => {
    const handleOutsideClick = () => setOpenDropdownId(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  return (
    <div className="glass-card p-4 sm:p-6 rounded-2xl border border-slate-200/70 dark:border-white/10 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="space-y-0.5">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
            Overdue Loans Requiring Action
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Send overdue notices, collect accrued fines, and process unified return transactions
          </p>
        </div>
        <span className="badge badge-danger text-xs font-bold shrink-0">
          {overdueLoans.length} Overdue Items
        </span>
      </div>

      <div className="overflow-x-auto min-w-0 custom-scrollbar">
        <table className="custom-table min-w-[950px] w-full">
          <thead>
            <tr>
              <th className="min-w-[180px]">Book Title</th>
              <th className="min-w-[110px]">Barcode</th>
              <th className="min-w-[140px]">Member Name</th>
              <th className="min-w-[130px]">Branch</th>
              <th className="min-w-[100px]">Due Date</th>
              <th className="min-w-[110px]">Accrued Fine</th>
              <th className="min-w-[240px] text-right">Circulation Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={7} className="py-3 px-4">
                    <div className="h-7 w-full rounded-lg skeleton-shimmer" />
                  </td>
                </tr>
              ))
            ) : overdueLoans.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-xs text-slate-400 font-medium">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <CheckCircle2 size={24} className="text-emerald-500" />
                    <span>No loans are currently overdue. Excellent!</span>
                  </div>
                </td>
              </tr>
            ) : (
              overdueLoans.map((item) => {
                const isDropdownOpen = openDropdownId === item.id;
                const fineVal = parseFloat(item.accruedFine || item.fineAmount || 0);

                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="font-bold text-slate-900 dark:text-white max-w-[200px]">
                      <div className="truncate" title={item.bookTitle}>{item.bookTitle}</div>
                    </td>
                    <td>
                      <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {item.barcode}
                      </code>
                    </td>
                    <td className="whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">
                      {item.memberName}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                        🏢 {item.branchName || item.issueBranchName || 'Main Branch'}
                      </span>
                    </td>
                    <td className="text-rose-600 dark:text-rose-400 font-bold text-xs whitespace-nowrap">
                      {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : ''}
                    </td>
                    <td className="text-rose-600 dark:text-rose-400 font-extrabold text-xs whitespace-nowrap">
                      ₹{fineVal.toFixed(2)}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                        {/* Send Reminder */}
                        <button
                          type="button"
                          onClick={() => onSendReminder(item)}
                          className="h-7 px-2.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                          title="Send email / SMS overdue notice"
                        >
                          <Bell size={12} className="text-amber-500" />
                          <span>Remind</span>
                        </button>

                        {/* Unified Return Transaction */}
                        <button
                          type="button"
                          onClick={() => onReturn(item)}
                          className="h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
                          title="Process unified return transaction"
                        >
                          <CheckCircle2 size={13} />
                          <span>Process Return</span>
                        </button>

                        {/* Quick Collect if Fine Exists */}
                        {fineVal > 0 && (
                          <button
                            type="button"
                            onClick={() => onPayFine(item.id)}
                            className="h-7 px-2 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/25 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            title="Collect fine payment"
                          >
                            <IndianRupee size={12} className="text-purple-500" />
                            <span>Collect</span>
                          </button>
                        )}

                        {/* More Dropdown */}
                        <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setOpenDropdownId(isDropdownOpen ? null : item.id)}
                            className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 text-xs flex items-center justify-center cursor-pointer transition"
                            title="More actions"
                          >
                            <MoreHorizontal size={14} />
                          </button>

                          {isDropdownOpen && (
                            <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-white dark:bg-[#0e1726] border border-slate-200 dark:border-slate-700 shadow-xl py-1 z-30 animate-in fade-in zoom-in-95 duration-100 text-left">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenDropdownId(null);
                                  onAssessFine?.(item);
                                }}
                                className="w-full px-3 py-2 text-left text-xs font-bold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 flex items-center gap-2"
                              >
                                <IndianRupee size={13} />
                                <span>Assess Custom Fine</span>
                              </button>

                              {fineVal > 0 && onWaiveFine && (
                                <>
                                  <div className="border-t border-slate-100 dark:border-white/5 my-1" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenDropdownId(null);
                                      onWaiveFine(item);
                                    }}
                                    className="w-full px-3 py-2 text-left text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                                  >
                                    <ShieldAlert size={13} />
                                    <span>Waive Fine</span>
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
