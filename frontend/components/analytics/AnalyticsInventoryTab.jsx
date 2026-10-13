'use client';
import React from 'react';
import { Layers, Bookmark, CheckCircle2, AlertTriangle, ShieldCheck, Box } from 'lucide-react';
import { DonutDistributionChart, BarMetricChart, EmptyChartState, CHART_COLORS } from './AnalyticsCharts';

export default function AnalyticsInventoryTab({
  reportData,
  isReportLoading
}) {
  if (isReportLoading) {
    return (
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-12 text-center text-slate-400 text-xs font-semibold">
        Loading inventory holdings and shelf capacity metrics...
      </div>
    );
  }

  const summary = reportData?.summary || {};
  const shelves = reportData?.shelves || [];
  const categories = reportData?.categories || [];

  // Prepare Inventory Status Donut Data
  const inventoryStatusData = [
    { label: 'Available on Shelf', value: summary.available || 0, color: '#10b981' },
    { label: 'Issued / In Circulation', value: summary.issued || 0, color: '#8b5cf6' },
    { label: 'Reserved / On Hold', value: summary.reserved || 0, color: '#f59e0b' },
    { label: 'In Transit / Repair', value: summary.inTransit || 0, color: '#06b6d4' },
    { label: 'Damaged', value: summary.damaged || 0, color: '#f97316' },
    { label: 'Lost', value: summary.lost || 0, color: '#f43f5e' }
  ].filter(d => d.value > 0);

  // Prepare Category Holdings Bar Data
  const categoryBarData = (categories || []).map((c, idx) => ({
    label: c.category,
    sublabel: `${c.availableCopies || 0} available`,
    value: c.totalCopies || 0,
    color: CHART_COLORS[idx % CHART_COLORS.length]
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Copies</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 font-mono">{summary.totalCopies || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Available</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1 font-mono">{summary.available || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Issued / On Loan</p>
          <p className="text-xl font-extrabold text-purple-600 mt-1 font-mono">{summary.issued || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Reserved</p>
          <p className="text-xl font-extrabold text-amber-600 mt-1 font-mono">{summary.reserved || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Lost</p>
          <p className="text-xl font-extrabold text-rose-600 mt-1 font-mono">{summary.lost || 0}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-orange-600 uppercase tracking-wider">Damaged</p>
          <p className="text-xl font-extrabold text-orange-600 mt-1 font-mono">{summary.damaged || 0}</p>
        </div>
      </div>

      {/* Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Layers size={18} className="text-emerald-500" />
              Copy Status Breakdown
            </h3>
            <span className="text-[11px] font-bold text-slate-500">Holdings Health</span>
          </div>
          <DonutDistributionChart
            data={inventoryStatusData}
            centerLabel="Total Copies"
            size={180}
          />
        </div>

        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Box size={18} className="text-purple-600" />
              Holdings by Category
            </h3>
            <span className="text-[11px] font-bold text-slate-500">Volume Ranking</span>
          </div>
          <BarMetricChart
            data={categoryBarData}
            valueSuffix="copies"
            barColor="#8b5cf6"
          />
        </div>
      </div>

      {/* Shelf Allocation & Capacity Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
            Physical Shelf Allocation & Capacity Utilization
          </h3>
          <span className="text-xs font-bold text-slate-500">{shelves.length} Shelves Configured</span>
        </div>

        {shelves.length === 0 ? (
          <EmptyChartState message="No physical shelves registered yet for this branch." height={150} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Shelf Name</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Stored Copies</th>
                  <th className="px-4 py-3">Available Space</th>
                  <th className="px-4 py-3">Occupancy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {shelves.map((s) => {
                  const capacity = Number(s.capacity) || 0;
                  const currentBooks = Number(s.currentBooks) || 0;
                  const occupancyPct = capacity > 0 ? Math.min(100, Math.round((currentBooks / capacity) * 100)) : 0;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{s.shelfName}</td>
                      <td className="px-4 py-3 font-mono text-slate-500">{s.shelfCode || '—'}</td>
                      <td className="px-4 py-3 text-slate-500">{s.branchName || 'Main Library'}</td>
                      <td className="px-4 py-3 text-slate-500 font-mono">{capacity}</td>
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white font-mono">{currentBooks}</td>
                      <td className="px-4 py-3 text-emerald-600 font-mono font-bold">
                        {s.availableSpace ?? Math.max(0, capacity - currentBooks)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                occupancyPct > 90 ? 'bg-rose-500' : occupancyPct > 70 ? 'bg-amber-500' : 'bg-purple-600'
                              }`}
                              style={{ width: `${occupancyPct}%` }}
                            />
                          </div>
                          <span className="font-mono text-[10px] font-bold text-slate-600 dark:text-slate-400">
                            {occupancyPct}%
                          </span>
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
    </div>
  );
}
