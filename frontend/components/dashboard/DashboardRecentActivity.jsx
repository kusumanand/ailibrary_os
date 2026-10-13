'use client';
import React from 'react';
import { Activity, Clock, RotateCcw, CheckCircle2, UserPlus, Bookmark, ShoppingBag, ArrowRight } from 'lucide-react';

export default function DashboardRecentActivity({
  transactions = [],
  navigate,
  activeRole = ''
}) {
  const transactionList = Array.isArray(transactions) ? transactions : [];
  const isAssistantLibrarian = activeRole === 'assistant_librarian';

  const getActionBadge = (action = '', mod = '') => {
    const act = action.toLowerCase();
    if (act.includes('issue')) {
      return {
        label: 'Book Issued',
        color: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25',
        icon: RotateCcw
      };
    }
    if (act.includes('return')) {
      return {
        label: 'Book Returned',
        color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
        icon: CheckCircle2
      };
    }
    if (act.includes('renew')) {
      return {
        label: 'Loan Renewed',
        color: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
        icon: Clock
      };
    }
    if (act.includes('reservation')) {
      return {
        label: 'Hold Placed',
        color: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
        icon: Bookmark
      };
    }
    if (act.includes('guest')) {
      return {
        label: 'Guest Checked In',
        color: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25',
        icon: UserPlus
      };
    }
    if (act.includes('po') || act.includes('order')) {
      return {
        label: 'PO Created',
        color: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
        icon: ShoppingBag
      };
    }
    return {
      label: action || 'Operational Event',
      color: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
      icon: Activity
    };
  };

  const formatEventDate = (dateStr) => {
    if (!dateStr) return 'Just now';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Recent';
    }
  };

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Activity size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Recent Library Activity Stream
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Real-time audit log of circulation checkouts, visitor desk &amp; catalog events
          </p>
        </div>
        {!isAssistantLibrarian && (
          <button
            onClick={() => navigate?.('security')}
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Audit Logs</span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>

      {/* Activity Feed Stream (Responsive & Clean - No Horizontal Overflow) */}
      <div className="space-y-2.5 flex-1 min-h-[220px]">
        {transactionList.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-medium rounded-xl border border-dashed border-slate-200 dark:border-white/10">
            No activity stream events recorded for this branch context.
          </div>
        ) : (
          transactionList.slice(0, 7).map((tx, idx) => {
            const badge = getActionBadge(tx.action || tx.transaction, tx.module);
            const Icon = badge.icon;
            const userName = tx.member || tx.staff || 'System Event';
            const userInitial = userName.trim()[0]?.toUpperCase() || 'U';

            return (
              <div
                key={idx}
                className="p-3 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:border-indigo-500/30 hover:bg-slate-100/60 dark:hover:bg-white/[0.05] transition-all"
              >
                {/* Left: User Avatar + Member info & Subject */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                    {userInitial}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                      <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                        {userName}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium hidden xs:inline">
                        • {tx.module || 'Circulation'}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5" title={tx.book || tx.details || ''}>
                      {tx.book || tx.details || 'General operational update'}
                    </div>
                  </div>
                </div>

                {/* Right: Badge + Timestamp */}
                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-200/40 dark:border-white/5">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.color}`}>
                    <Icon size={11} className="shrink-0" />
                    <span className="whitespace-nowrap">{badge.label}</span>
                  </span>

                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatEventDate(tx.date)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
