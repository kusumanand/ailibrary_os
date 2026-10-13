'use client';
import React from 'react';
import { CreditCard, Plus, Pencil, Trash2, Users } from 'lucide-react';

/**
 * MembershipPlansTab
 * Single Responsibility: Table and controls for creating, editing, and managing member membership plans.
 */
export default function MembershipPlansTab({
  plans = [],
  currency = 'INR',
  onAddPlan,
  onEditPlan,
  onDeletePlan
}) {
  const uniquePlans = React.useMemo(() => {
    const seen = new Set();
    return (plans || []).filter((p) => {
      if (!p || !p.id || seen.has(p.id) || seen.has(p.name)) return false;
      seen.add(p.id);
      seen.add(p.name);
      return true;
    });
  }, [plans]);

  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="text-fuchsia-600 dark:text-fuchsia-400" size={18} />
            Membership Tier Plans & Fine Rates
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage borrower tiers, maximum simultaneous book allocations, loan limits, and daily fine rates.
          </p>
        </div>
        <button
          type="button"
          onClick={onAddPlan}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-fuchsia-600 hover:bg-fuchsia-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition shrink-0"
        >
          <Plus size={14} /> Add Membership Plan
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3 rounded-l-xl">Plan Name</th>
              <th className="px-4 py-3">Max Books</th>
              <th className="px-4 py-3">Loan Duration</th>
              <th className="px-4 py-3">Fine / Day</th>
              <th className="px-4 py-3">Monthly Subscription</th>
              <th className="px-4 py-3 text-right rounded-r-xl">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {uniquePlans.length === 0 ? (
              <tr>
                <td colSpan="6" className="px-4 py-8 text-center text-slate-400 italic">
                  No membership plans created yet. Click &quot;Add Membership Plan&quot; to configure your first tier.
                </td>
              </tr>
            ) : (
              uniquePlans.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition">
                  <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-fuchsia-500" />
                    {p.name}
                  </td>
                  <td className="px-4 py-3.5 font-bold text-slate-800 dark:text-slate-200">
                    {p.maxBooksAllowed} Books
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400">
                    {p.maxBorrowDays} Days
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900 dark:text-white">
                    {currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹'}{Number(p.finePerDay || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold text-slate-900 dark:text-white">
                    {currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '₹'}{Number(p.monthlyFee || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEditPlan(p)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition cursor-pointer"
                        title="Edit Plan"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePlan(p.id, p.name)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                        title="Delete Plan"
                      >
                        <Trash2 size={14} />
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
