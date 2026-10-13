'use client';
import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  RotateCcw,
  Clock,
  ArrowRight,
  CheckCircle2,
  User
} from 'lucide-react';
import { api } from '../../lib/api';

export default function DashboardAssistantDueAndOverdue({
  dueToday = [],
  overdueList = [],
  navigate,
  loading = false,
  onRefresh
}) {
  const [activeTab, setActiveTab] = useState('dueToday'); // 'dueToday' | 'overdue'
  const [processingId, setProcessingId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const dueList = Array.isArray(dueToday) ? dueToday : [];
  const overList = Array.isArray(overdueList) ? overdueList : [];

  const handleQuickReturn = async (id, title) => {
    if (!id || processingId) return;
    setProcessingId(id);
    setActionSuccess('');
    setActionError('');
    try {
      await api.post(`/circulation/${id}/return`, {});
      setActionSuccess(`"${title || 'Book'}" has been successfully marked as returned.`);
      if (typeof onRefresh === 'function') onRefresh();
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (err) {
      setActionError(err?.message || 'Failed to process return. Please use Circulation Desk.');
      setTimeout(() => setActionError(''), 4000);
    } finally {
      setProcessingId(null);
    }
  };

  const currentRecords = activeTab === 'dueToday' ? dueList : overList;

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl space-y-4">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              activeTab === 'overdue' && overList.length > 0
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
            }`}>
              {activeTab === 'overdue' ? <AlertTriangle size={15} /> : <Calendar size={15} />}
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Due Today &amp; Overdue Monitor
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Immediate loan return deadlines and overdue patron tracking for this branch
          </p>
        </div>

        {/* Tab Switcher & Quick Desk Link */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/60 dark:border-white/10">
            <button
              onClick={() => setActiveTab('dueToday')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'dueToday'
                  ? 'bg-white dark:bg-[#0b1120] text-amber-700 dark:text-amber-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Calendar size={12} />
              <span>Due Today</span>
              <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-extrabold">
                {dueList.length}
              </span>
            </button>
            <button
              onClick={() => setActiveTab('overdue')}
              className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'overdue'
                  ? 'bg-white dark:bg-[#0b1120] text-rose-700 dark:text-rose-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <AlertTriangle size={12} />
              <span>Overdue</span>
              <span className={`px-1.5 py-0.2 text-[10px] rounded-full font-extrabold ${
                overList.length > 0
                  ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300'
                  : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-400'
              }`}>
                {overList.length}
              </span>
            </button>
          </div>

          <button
            onClick={() => navigate?.(activeTab === 'overdue' ? 'circulation' : 'circulation')}
            className="h-8 px-3 text-xs rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 font-bold border border-indigo-200/50 dark:border-indigo-800/40 transition flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>All Loans</span>
            <ArrowRight size={12} />
          </button>
        </div>
      </div>

      {/* Notifications / Feedback */}
      {actionSuccess && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 size={14} className="shrink-0 text-emerald-500" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2 animate-in fade-in">
          <AlertTriangle size={14} className="shrink-0 text-rose-500" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Content Table / Empty States */}
      {loading && currentRecords.length === 0 ? (
        <div className="space-y-2 py-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl skeleton-shimmer" />
          ))}
        </div>
      ) : currentRecords.length === 0 ? (
        <div className="py-10 text-center rounded-xl bg-slate-50/50 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/10">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2.5 ${
            activeTab === 'overdue'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500'
              : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500'
          }`}>
            <CheckCircle2 size={20} />
          </div>
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {activeTab === 'dueToday' ? 'No Books Due Today' : 'No Overdue Books Found'}
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-0.5">
            {activeTab === 'dueToday'
              ? 'All borrowed books from this branch are within their standard loan schedule.'
              : 'All active patron checkouts are on track. No late returns or overdue penalties at this branch.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200/70 dark:border-white/10 text-slate-500 dark:text-slate-400 font-extrabold uppercase text-[10px] tracking-wider bg-slate-50/50 dark:bg-white/[0.02]">
                <th className="py-2.5 px-3 rounded-l-lg">Book Title</th>
                <th className="py-2.5 px-3">Borrower / Member</th>
                <th className="py-2.5 px-3">Barcode</th>
                <th className="py-2.5 px-3">Due Date</th>
                {activeTab === 'overdue' && <th className="py-2.5 px-3">Overdue Time</th>}
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 rounded-r-lg text-right">Quick Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium text-slate-800 dark:text-slate-200">
              {currentRecords.map((item, idx) => (
                <tr
                  key={item.id || idx}
                  className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors"
                >
                  <td className="py-2.5 px-3 max-w-[200px] sm:max-w-[260px]">
                    <div className="space-y-0.5">
                      <span className="font-bold text-slate-900 dark:text-white line-clamp-1">
                        {item.bookTitle || 'Untitled Book'}
                      </span>
                      {item.bookAuthor && (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          by {item.bookAuthor}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <User size={12} className="text-slate-400" />
                      <span className="text-slate-800 dark:text-slate-200 font-semibold">
                        {item.memberName || 'Patron'}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <code className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-mono font-bold">
                      {item.barcode || 'N/A'}
                    </code>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`font-semibold ${
                      activeTab === 'overdue'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}>
                      {item.dueDate ? String(item.dueDate).slice(0, 10) : 'Today'}
                    </span>
                  </td>
                  {activeTab === 'overdue' && (
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                        <AlertTriangle size={10} />
                        <span>{item.daysOverdue ? `${item.daysOverdue}d late` : 'Overdue'}</span>
                      </span>
                    </td>
                  )}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold border uppercase tracking-wider ${
                      activeTab === 'overdue'
                        ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
                        : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20'
                    }`}>
                      {activeTab === 'overdue' ? 'Overdue' : 'Due Today'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleQuickReturn(item.id, item.bookTitle)}
                        disabled={processingId === item.id}
                        className="h-7 px-2.5 text-[11px] font-bold rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 shadow-xs transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        title="Process Book Return"
                      >
                        <RotateCcw size={11} className={processingId === item.id ? 'animate-spin' : ''} />
                        <span>Return</span>
                      </button>
                      <button
                        onClick={() => navigate?.('circulation')}
                        className="h-7 px-2 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/15 transition cursor-pointer"
                        title="Open in Circulation Module"
                      >
                        View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
