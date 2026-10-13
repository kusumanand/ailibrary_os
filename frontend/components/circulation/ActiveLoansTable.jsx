import React, { useState } from 'react';
import {
  Calendar,
  AlertOctagon,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  IndianRupee,
  MoreHorizontal,
  Wrench,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';

/**
 * ActiveLoansTable
 * Single Responsibility: Renders active circulation loans with clean, even action triggers:
 * Return, Renew, Mark Damaged, Mark Lost, Assess Fine, Pay Fine, and Waive Fine.
 */
export default function ActiveLoansTable({
  loans = [],
  isLoading = false,
  onReturn,
  onMarkDamaged,
  onMarkLost,
  onAssessFine,
  onRenew,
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
      <div className="overflow-x-auto min-w-0 custom-scrollbar">
        <table className="custom-table min-w-[1050px] w-full">
          <thead>
            <tr>
              <th className="min-w-[200px]">Issued Book Title</th>
              <th className="min-w-[110px]">Barcode</th>
              <th className="min-w-[140px]">Member Name</th>
              <th className="min-w-[130px]">Branch</th>
              <th className="min-w-[100px]">Issue Date</th>
              <th className="min-w-[120px]">Smart Due Date</th>
              <th className="min-w-[110px]">Fine Balance</th>
              <th className="min-w-[90px]">Status</th>
              <th className="min-w-[260px] text-right">Circulation Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={9} className="py-3 px-4">
                    <div className="h-7 w-full rounded-lg skeleton-shimmer" />
                  </td>
                </tr>
              ))
            ) : loans.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-xs text-slate-400 font-medium">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <CheckCircle2 size={24} className="text-emerald-500" />
                    <span>No active loan records currently logged. All books accounted for.</span>
                  </div>
                </td>
              </tr>
            ) : (
              loans.map((item) => {
                const fineBal = parseFloat(item.accruedFine || item.fineAmount || 0) - parseFloat(item.finePaid || 0) - parseFloat(item.waivedAmount || 0);
                const isOverdue = item.status === 'overdue' || (item.dueDate && new Date(item.dueDate) < new Date() && item.status === 'issued');
                const isDropdownOpen = openDropdownId === item.id;

                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="font-bold text-slate-900 dark:text-white max-w-[220px]">
                      <div className="truncate" title={item.bookTitle}>{item.bookTitle}</div>
                      {item.damageReason && (
                        <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1 mt-0.5">
                          <AlertTriangle size={10} className="shrink-0" />
                          <span className="truncate">Damage: {item.damageReason}</span>
                        </div>
                      )}
                      {item.remarks && !item.damageReason && (
                        <div className="text-[10px] text-slate-400 font-normal truncate max-w-[180px] mt-0.5">
                          {item.remarks}
                        </div>
                      )}
                    </td>
                    <td>
                      <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 whitespace-nowrap font-bold text-slate-800 dark:text-slate-200">
                        {item.barcode}
                      </code>
                    </td>
                    <td className="whitespace-nowrap font-medium text-slate-800 dark:text-slate-200">
                      {item.memberName}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                        🏢 {item.issueBranchName || item.branchName || 'Main Branch'}
                      </span>
                    </td>
                    <td className="text-slate-500 text-xs whitespace-nowrap">
                      {item.issueDate ? new Date(item.issueDate).toLocaleDateString() : ''}
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1 font-bold text-xs whitespace-nowrap ${isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        <Calendar size={13} className="shrink-0" />
                        {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : ''}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      {fineBal > 0 ? (
                        <div className="space-y-0.5">
                          <span className="text-rose-600 dark:text-rose-400 font-extrabold text-xs">
                            ₹{fineBal.toFixed(2)}
                          </span>
                          {item.fineType && item.fineType !== 'none' && (
                            <span className="block text-[9px] uppercase font-bold text-slate-400">
                              ({item.fineType})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-xs font-medium">₹0.00</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${item.status === 'lost' ? 'badge-danger' : item.status === 'overdue' || isOverdue ? 'badge-danger' : item.status === 'returned' ? 'badge-basic' : 'badge-standard'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                        {/* Unified Return Transaction Action */}
                        {item.status !== 'returned' && item.status !== 'lost' && (
                          <button
                            type="button"
                            onClick={() => onReturn(item)}
                            className="h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
                            title="Process return transaction (Normal, Damaged, Lost or Renew)"
                          >
                            <CheckCircle2 size={13} />
                            <span>Process Return</span>
                          </button>
                        )}

                        {/* Quick Fine Settlement if outstanding balance exists */}
                        {fineBal > 0 && (
                          <button
                            type="button"
                            onClick={() => onPayFine(item.id)}
                            className="h-7 px-2 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/25 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            title="Collect / pay outstanding fine balance"
                          >
                            <IndianRupee size={12} className="text-purple-500" />
                            <span>Collect</span>
                          </button>
                        )}

                        {/* More Desk Actions Dropdown */}
                        <div className="relative inline-block text-left" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => setOpenDropdownId(isDropdownOpen ? null : item.id)}
                            className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 text-xs flex items-center justify-center cursor-pointer transition"
                            title="More desk actions"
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

                              {fineBal > 0 && onWaiveFine && (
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


