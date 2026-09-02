import React from 'react';

/**
 * BranchComparisonTab
 * Single Responsibility: Multi-branch comparison matrix table for copies, loans, staff, and members.
 */
export default function BranchComparisonTab({ branchList = [] }) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
        Multi-Branch Performance & Inventory Comparison Matrix
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Branch Location</th>
              <th className="px-4 py-3">Branch Code</th>
              <th className="px-4 py-3">Physical Copies</th>
              <th className="px-4 py-3">Available Copies</th>
              <th className="px-4 py-3">Active Loans</th>
              <th className="px-4 py-3">Staff Count</th>
              <th className="px-4 py-3">Registered Patrons</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {branchList.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{b.name}</td>
                <td className="px-4 py-3 font-mono text-purple-600 font-bold">{b.code}</td>
                <td className="px-4 py-3 font-bold">{b.totalCopies || 0}</td>
                <td className="px-4 py-3 text-emerald-600 font-bold">{b.availableCopies || 0}</td>
                <td className="px-4 py-3 text-indigo-600 font-bold">{b.activeLoans || 0}</td>
                <td className="px-4 py-3">{b.staffCount || 0}</td>
                <td className="px-4 py-3 font-bold">{b.memberCount || 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
