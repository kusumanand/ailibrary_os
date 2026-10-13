'use client';
import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  Bookmark,
  ArrowRight,
  User,
  PackageCheck,
  AlertTriangle
} from 'lucide-react';
import { api } from '../../lib/api';

export default function DashboardAssistantReservations({
  reservations = [],
  navigate,
  loading = false,
  onRefresh
}) {
  const [processingId, setProcessingId] = useState(null);
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  const resList = Array.isArray(reservations) ? reservations : [];

  const handleMarkReady = async (id, title) => {
    if (!id || processingId) return;
    setProcessingId(id);
    setActionSuccess('');
    setActionError('');
    try {
      await api.post(`/reservations/${id}/ready`, {});
      setActionSuccess(`"${title || 'Hold'}" marked ready for patron pickup.`);
      if (typeof onRefresh === 'function') onRefresh();
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (err) {
      setActionError(err?.message || 'Failed to update reservation state.');
      setTimeout(() => setActionError(''), 4000);
    } finally {
      setProcessingId(null);
    }
  };

  const handleFulfill = async (id, title) => {
    if (!id || processingId) return;
    setProcessingId(id);
    setActionSuccess('');
    setActionError('');
    try {
      await api.post(`/reservations/${id}/fulfill`, {});
      setActionSuccess(`"${title || 'Reservation'}" fulfilled and issued to member.`);
      if (typeof onRefresh === 'function') onRefresh();
      setTimeout(() => setActionSuccess(''), 4000);
    } catch (err) {
      setActionError(err?.message || 'Failed to fulfill reservation.');
      setTimeout(() => setActionError(''), 4000);
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status = '') => {
    const s = String(status).toLowerCase();
    if (s === 'ready' || s === 'ready_for_pickup') {
      return {
        label: 'Ready for Pickup',
        bg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
        icon: PackageCheck
      };
    }
    if (s === 'pending') {
      return {
        label: 'Pending Allocation',
        bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
        icon: Clock
      };
    }
    if (s === 'approved') {
      return {
        label: 'Approved',
        bg: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25',
        icon: CheckCircle2
      };
    }
    if (s === 'fulfilled') {
      return {
        label: 'Fulfilled',
        bg: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25',
        icon: CheckCircle2
      };
    }
    return {
      label: status || 'Active',
      bg: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
      icon: Bookmark
    };
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recent';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Recent';
    }
  };

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl space-y-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-pink-500/10 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0">
              <Bookmark size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Reservations &amp; Holds Queue
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-pink-500/10 text-pink-700 dark:text-pink-300 border border-pink-500/20">
              {resList.length} Active
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Patron hold requests and counter pickup desk staging for this branch
          </p>
        </div>

        <button
          onClick={() => navigate?.('circulation')}
          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
        >
          <span>Holds Desk</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Notifications */}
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

      {/* Content */}
      {loading && resList.length === 0 ? (
        <div className="space-y-2 py-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl skeleton-shimmer" />
          ))}
        </div>
      ) : resList.length === 0 ? (
        <div className="py-10 text-center rounded-xl bg-slate-50/50 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/10 flex-1 flex flex-col items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-pink-50 dark:bg-pink-950/40 text-pink-500 flex items-center justify-center mb-2.5">
            <Bookmark size={20} />
          </div>
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
            No Pending Holds in Queue
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto mt-0.5">
            Patron reservations staged for pickup at this branch will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto custom-scrollbar flex-1">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200/70 dark:border-white/10 text-slate-500 dark:text-slate-400 font-extrabold uppercase text-[10px] tracking-wider bg-slate-50/50 dark:bg-white/[0.02]">
                <th className="py-2.5 px-3 rounded-l-lg">Book Title</th>
                <th className="py-2.5 px-3">Member</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 rounded-r-lg text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium text-slate-800 dark:text-slate-200">
              {resList.map((res, idx) => {
                const statusMeta = getStatusBadge(res.status);
                const isReady = res.status === 'ready' || res.status === 'ready_for_pickup';
                return (
                  <tr
                    key={res.id || idx}
                    className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-2.5 px-3 max-w-[180px] sm:max-w-[220px]">
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-900 dark:text-white line-clamp-1">
                          {res.bookTitle || 'Untitled Book'}
                        </span>
                        {res.copyBarcode && (
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                            Copy: {res.copyBarcode}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <User size={12} className="text-slate-400" />
                        <span className="text-slate-800 dark:text-slate-200 font-semibold">
                          {res.memberName || 'Patron'}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      {formatDate(res.createdAt || res.date)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${statusMeta.bg}`}>
                        <span>{statusMeta.label}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {isReady ? (
                          <button
                            onClick={() => handleFulfill(res.id, res.bookTitle)}
                            disabled={processingId === res.id}
                            className="h-7 px-2.5 text-[11px] font-bold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Issue to patron"
                          >
                            <CheckCircle2 size={11} className={processingId === res.id ? 'animate-spin' : ''} />
                            <span>Issue</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleMarkReady(res.id, res.bookTitle)}
                            disabled={processingId === res.id}
                            className="h-7 px-2.5 text-[11px] font-bold rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 shadow-xs transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Mark ready for pickup"
                          >
                            <PackageCheck size={11} className={processingId === res.id ? 'animate-spin' : ''} />
                            <span>Ready</span>
                          </button>
                        )}
                        <button
                          onClick={() => navigate?.('circulation')}
                          className="h-7 px-2 text-[11px] font-semibold rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/15 transition cursor-pointer"
                        >
                          Desk
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
