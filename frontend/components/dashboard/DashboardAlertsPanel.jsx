'use client';
import React from 'react';
import { AlertTriangle, Clock, RotateCcw, UserX, AlertOctagon, CheckCircle2, ShoppingBag, ArrowRight } from 'lucide-react';

export default function DashboardAlertsPanel({
  alerts = [],
  navigate,
  activeRole = '',
  user = null
}) {
  const normRole = (activeRole || user?.role || 'tenant_admin').toLowerCase();
  const isStaffWithoutAdmin = ['librarian', 'assistant_librarian'].includes(normRole);

  // Filter out admin-only alerts (e.g. procurement/PO approvals) for librarians/assistants
  const rawList = Array.isArray(alerts) ? alerts : [];
  const alertList = isStaffWithoutAdmin
    ? rawList.filter(a => a.type !== 'procurement')
    : rawList;

  const getAlertIcon = (type = '') => {
    switch (type) {
      case 'overdue':
        return { icon: AlertOctagon, color: 'text-rose-500 bg-rose-500/10 border-rose-500/20' };
      case 'due_today':
        return { icon: Clock, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
      case 'reservations':
        return { icon: RotateCcw, color: 'text-cyan-500 bg-cyan-500/10 border-cyan-500/20' };
      case 'expired_members':
        return { icon: UserX, color: 'text-purple-500 bg-purple-500/10 border-purple-500/20' };
      case 'procurement':
        return { icon: ShoppingBag, color: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20' };
      default:
        return { icon: AlertTriangle, color: 'text-amber-500 bg-amber-500/10 border-amber-500/20' };
    }
  };

  const handleAlertClick = (alert) => {
    if (alert.href) {
      const cleanPath = alert.href.replace('/tenant/', '');
      if (cleanPath === 'procurement' && isStaffWithoutAdmin) {
        navigate?.('books');
      } else {
        navigate?.(cleanPath);
      }
    } else {
      navigate?.('circulation');
    }
  };

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Action &amp; Operational Alerts
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            System bottlenecks, pending approvals &amp; overdue triage items
          </p>
        </div>

        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
          {alertList.length} Action Items
        </span>
      </div>

      {/* Alerts Roster */}
      <div className="space-y-2 flex-1">
        {alertList.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400 font-medium rounded-xl border border-dashed border-slate-200 dark:border-white/10 flex flex-col items-center justify-center gap-2">
            <CheckCircle2 size={24} className="text-emerald-500" />
            <span>All systems clear. No critical alerts pending triage.</span>
          </div>
        ) : (
          alertList.map((alt, idx) => {
            const { icon: Icon, color } = getAlertIcon(alt.type);

            return (
              <div
                key={idx}
                onClick={() => handleAlertClick(alt)}
                className="p-3 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-3 hover:border-amber-500/30 hover:bg-slate-100/60 dark:hover:bg-white/[0.05] transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`p-2 rounded-lg border shrink-0 ${color}`}>
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                      {alt.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {alt.detail}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0b1120] text-slate-700 dark:text-slate-300 text-[10px] font-bold border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0 flex items-center gap-1 group-hover:border-amber-500/40"
                >
                  <span>Resolve</span>
                  <ArrowRight size={10} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
