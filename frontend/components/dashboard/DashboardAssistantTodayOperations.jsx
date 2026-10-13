'use client';
import React, { useState } from 'react';
import {
  Clock,
  RotateCcw,
  CheckCircle2,
  Bookmark,
  ArrowRight,
  Search,
  Layers,
  Inbox
} from 'lucide-react';

export default function DashboardAssistantTodayOperations({
  operations = [],
  navigate,
  loading = false
}) {
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const opList = Array.isArray(operations) ? operations : [];

  const filteredOps = opList.filter((op) => {
    const matchesType =
      filterType === 'all' ||
      (filterType === 'issue' && (op.type === 'issue' || op.type === 'Issue')) ||
      (filterType === 'return' && (op.type === 'return' || op.type === 'Return')) ||
      (filterType === 'renew' && (op.type === 'renew' || op.type === 'Renew')) ||
      (filterType === 'reservation' && (op.type === 'reservation' || op.type === 'Reservation'));

    const searchLower = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !searchLower ||
      (op.bookTitle && op.bookTitle.toLowerCase().includes(searchLower)) ||
      (op.memberName && op.memberName.toLowerCase().includes(searchLower)) ||
      (op.barcode && op.barcode.toLowerCase().includes(searchLower));

    return matchesType && matchesSearch;
  });

  const getEventBadge = (type = '') => {
    const t = String(type).toLowerCase();
    if (t.includes('issue')) {
      return {
        label: 'Book Issue',
        bg: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/25',
        icon: RotateCcw
      };
    }
    if (t.includes('return')) {
      return {
        label: 'Book Return',
        bg: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
        icon: CheckCircle2
      };
    }
    if (t.includes('renew')) {
      return {
        label: 'Renewal',
        bg: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
        icon: Clock
      };
    }
    if (t.includes('reservation') || t.includes('hold')) {
      return {
        label: 'Reservation',
        bg: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
        icon: Bookmark
      };
    }
    return {
      label: type || 'Operation',
      bg: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
      icon: Layers
    };
  };

  const formatTime = (ts) => {
    if (!ts) return 'Today';
    try {
      const d = new Date(ts);
      if (isNaN(d.getTime())) return String(ts);
      return d.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return 'Today';
    }
  };

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Clock size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Today&apos;s Library Operations
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
              {opList.length} Processed
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Real-time branch circulation, returns, renewals &amp; reservation desk transactions
          </p>
        </div>

        {/* Filter and Search */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search title, member, barcode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 pl-8 pr-3 text-xs rounded-xl bg-white dark:bg-[#0b1120] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition w-44 sm:w-56 font-medium"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/5 p-0.5 rounded-xl border border-slate-200/60 dark:border-white/10">
            {['all', 'issue', 'return', 'renew', 'reservation'].map((tab) => (
              <button
                key={tab}
                onClick={() => setFilterType(tab)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg capitalize transition cursor-pointer ${
                  filterType === tab
                    ? 'bg-white dark:bg-[#0b1120] text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            onClick={() => navigate?.('circulation')}
            className="h-8 px-3 text-xs rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 font-bold border border-indigo-200/50 dark:border-indigo-800/40 transition flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Desk</span>
            <ArrowRight size={12} />
          </button>
        </div>
      </div>

      {/* Operations Table / List */}
      {loading && opList.length === 0 ? (
        <div className="space-y-2 py-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl skeleton-shimmer" />
          ))}
        </div>
      ) : filteredOps.length === 0 ? (
        <div className="py-10 text-center rounded-xl bg-slate-50/50 dark:bg-white/[0.02] border border-dashed border-slate-200 dark:border-white/10">
          <div className="w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 flex items-center justify-center mx-auto mb-2.5">
            <Inbox size={20} />
          </div>
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
            {searchQuery || filterType !== 'all' ? 'No Matching Transactions' : "No Operations Recorded Today"}
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-0.5">
            {searchQuery || filterType !== 'all'
              ? 'Try changing your search term or filtering options.'
              : 'Circulation checkouts, returns and reservations processed today at this branch will appear here.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200/70 dark:border-white/10 text-slate-500 dark:text-slate-400 font-extrabold uppercase text-[10px] tracking-wider bg-slate-50/50 dark:bg-white/[0.02]">
                <th className="py-2.5 px-3 rounded-l-lg">Time</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Book Title</th>
                <th className="py-2.5 px-3">Member</th>
                <th className="py-2.5 px-3">Barcode / Copy</th>
                <th className="py-2.5 px-3">Staff</th>
                <th className="py-2.5 px-3 rounded-r-lg text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5 font-medium text-slate-800 dark:text-slate-200">
              {filteredOps.map((op, idx) => {
                const badge = getEventBadge(op.type);
                const Icon = badge.icon;
                return (
                  <tr
                    key={op.id || idx}
                    className="hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock size={11} className="text-slate-400" />
                        <span>{formatTime(op.timestamp || op.date || op.createdAt)}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${badge.bg}`}>
                        <Icon size={11} />
                        <span>{badge.label}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3 max-w-[200px] sm:max-w-[260px]">
                      <span className="font-bold text-slate-900 dark:text-white line-clamp-1">
                        {op.bookTitle || op.title || 'Untitled Book'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span className="text-slate-700 dark:text-slate-300 font-semibold">
                        {op.memberName || 'Patron'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <code className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-mono font-bold">
                        {op.barcode || 'N/A'}
                      </code>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-slate-600 dark:text-slate-400">
                      <span className="text-[11px] font-medium">
                        {op.staffName || 'Self / System'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-right">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 capitalize">
                        {op.status || 'Completed'}
                      </span>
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
