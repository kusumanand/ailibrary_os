'use client';
import React from 'react';
import { Users, UserPlus, UserCheck, UserX, ArrowRight } from 'lucide-react';

export default function DashboardMembershipAnalytics({
  membersData = {},
  navigate
}) {
  const summary = membersData.summary || {};
  const recent = Array.isArray(membersData.recent) ? membersData.recent : [];

  const total = Number(summary.total) || 0;
  const active = Number(summary.active) || 0;
  const expired = Number(summary.expired) || 0;
  const newThisMonth = Number(summary.newThisMonth) || 0;
  const withOverdues = Number(summary.withOverdues) || 0;

  return (
    <div className="glass-card p-4 sm:p-5 border-indigo-500/20 shadow-sm rounded-2xl flex flex-col space-y-4 h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Users size={15} />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Membership Health &amp; Growth
            </h2>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Patron retention, subscription tiers &amp; recently onboarded members
          </p>
        </div>

        <button
          onClick={() => navigate?.('members')}
          className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>Members Portal</span>
          <ArrowRight size={13} />
        </button>
      </div>

      {/* Metric Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-xl bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/20">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[10px] font-semibold uppercase">
            <span>Total Enrolled</span>
            <Users size={12} className="text-cyan-500" />
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {total.toLocaleString()}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[10px] font-semibold uppercase">
            <span>Active Borrowers</span>
            <UserCheck size={12} className="text-emerald-500" />
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            {active.toLocaleString()}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/20">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[10px] font-semibold uppercase">
            <span>New This Month</span>
            <UserPlus size={12} className="text-indigo-500" />
          </div>
          <div className="text-lg font-black text-slate-900 dark:text-white mt-1">
            +{newThisMonth.toLocaleString()}
          </div>
        </div>

        <div className="p-2.5 rounded-xl bg-rose-500/5 dark:bg-rose-500/10 border border-rose-500/20">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-[10px] font-semibold uppercase">
            <span>Expired / Overdue</span>
            <UserX size={12} className="text-rose-500" />
          </div>
          <div className="text-lg font-black text-rose-600 dark:text-rose-400 mt-1">
            {expired.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Recent Members Roster */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
          <span>Recent Member Registrations</span>
          <span className="text-[10px] text-slate-400 font-normal">Latest additions</span>
        </div>

        {recent.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-xl">
            No recent member records found.
          </div>
        ) : (
          <div className="space-y-2">
            {recent.slice(0, 4).map((m) => {
              const isExpired = m.status === 'expired';
              const initial = (m.name || 'M')[0].toUpperCase();

              return (
                <div
                  key={m.id}
                  onClick={() => navigate?.('members')}
                  className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 flex items-center justify-between hover:border-cyan-500/30 hover:bg-slate-100/60 dark:hover:bg-white/[0.05] transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-bold text-xs flex items-center justify-center shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {m.name}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {m.membershipId} • {m.plan}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      isExpired
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    }`}
                  >
                    {isExpired ? 'Expired' : 'Active'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
