'use client';
import React from 'react';
import { Building2, Layers, Users, TrendingUp, IndianRupee } from 'lucide-react';
import { BarMetricChart, EmptyChartState } from './AnalyticsCharts';

export default function AnalyticsBranchesTab({
  reportData,
  isReportLoading
}) {
  if (isReportLoading) {
    return (
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-12 text-center text-slate-400 text-xs font-semibold">
        Generating multi-branch operational comparison matrix...
      </div>
    );
  }

  const branches = Array.isArray(reportData) ? reportData : [];

  // Prepare Comparative Bar Data
  const circulationBarData = branches.map(b => ({
    label: b.branchName,
    sublabel: `${b.branchCode || ''}`,
    value: Number(b.issuesCount) || 0
  }));

  const inventoryBarData = branches.map(b => ({
    label: b.branchName,
    sublabel: `${b.availableCopies || 0} on shelf`,
    value: Number(b.totalCopies) || 0
  }));

  return (
    <div className="space-y-6">
      {/* Visual Branch Comparison Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp size={18} className="text-purple-600" />
              Circulation Volume by Branch
            </h3>
            <span className="text-[11px] font-bold text-slate-500">Loan Activity</span>
          </div>
          <BarMetricChart
            data={circulationBarData}
            valueSuffix="issues"
            barColor="#8b5cf6"
          />
        </div>

        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Layers size={18} className="text-cyan-500" />
              Physical Inventory Holdings by Branch
            </h3>
            <span className="text-[11px] font-bold text-slate-500">Book Copies</span>
          </div>
          <BarMetricChart
            data={inventoryBarData}
            valueSuffix="copies"
            barColor="#06b6d4"
          />
        </div>
      </div>

      {/* Operational Matrix Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Building2 className="text-purple-600" size={16} /> Multi-Branch Operational Performance Matrix
          </h3>
          <span className="text-xs font-bold text-slate-500">{branches.length} Active Branches</span>
        </div>

        {branches.length === 0 ? (
          <EmptyChartState message="No branch performance comparison data available." height={180} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Branch Name</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Total Copies</th>
                  <th className="px-4 py-3">Available</th>
                  <th className="px-4 py-3">Members</th>
                  <th className="px-4 py-3">Total Loans</th>
                  <th className="px-4 py-3">Active / Overdue</th>
                  <th className="px-4 py-3">Fines Collected (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {branches.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{b.branchName}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{b.branchCode || '—'}</td>
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{b.totalCopies || 0}</td>
                    <td className="px-4 py-3 font-mono text-emerald-600 font-semibold">{b.availableCopies ?? '—'}</td>
                    <td className="px-4 py-3 font-mono text-purple-600 font-semibold">{b.membersCount || 0}</td>
                    <td className="px-4 py-3 font-mono text-cyan-500 font-bold">{b.issuesCount || 0}</td>
                    <td className="px-4 py-3 font-mono">
                      <span className="text-slate-700 dark:text-slate-300 font-bold">{b.activeLoans ?? '—'}</span>
                      {Number(b.overdueLoans) > 0 && (
                        <span className="text-rose-500 font-bold ml-1.5">({b.overdueLoans} overdue)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-600">
                      ₹{(Number(b.finesCollected) || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
