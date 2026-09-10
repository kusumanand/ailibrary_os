import React from 'react';
import { CheckCircle2 } from 'lucide-react';

/**
 * GuestPortalMembership
 * Single Responsibility: Membership tier comparison cards and registration call-to-action.
 */
export default function GuestPortalMembership({ plans = [], onNavigateSignup }) {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Choose Your Membership Plan</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Unlock higher borrowing limits, digital DRM reader access, and AI research recommendations.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3 max-w-5xl mx-auto">
        {plans.map((p, idx) => (
          <div
            key={p.id}
            className={`glass-card p-8 rounded-3xl border flex flex-col justify-between relative ${
              idx === 1
                ? 'border-indigo-500/50 bg-gradient-to-b from-indigo-950/40 to-slate-900/60 shadow-xl scale-105'
                : 'border-slate-200 dark:border-white/10'
            }`}
          >
            {idx === 1 && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-bold uppercase tracking-wider bg-indigo-600 text-white px-3 py-0.5 rounded-full shadow-md">
                Most Popular
              </span>
            )}
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{p.name}</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-black text-indigo-600 dark:text-indigo-400">₹{p.monthlyFee}</span>
                <span className="text-xs text-slate-500">/ month</span>
              </div>

              <ul className="mt-6 space-y-3 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span>Up to <strong>{p.maxBooksAllowed}</strong> concurrent physical books</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span>Borrow period: <strong>{p.maxBorrowDays} days</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span>Overdue fine rate: <strong>₹{p.finePerDay}/day</strong></span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span>DRM Digital Library Access</span>
                </li>
              </ul>
            </div>

            <button
              onClick={onNavigateSignup}
              className={`mt-8 w-full btn ${idx === 1 ? 'btn-primary' : 'btn-secondary'} py-2.5 rounded-xl text-xs font-bold`}
            >
              Select Plan & Register
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
