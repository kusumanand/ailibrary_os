'use client';
import React from 'react';
import {
  BarChart3,
  Building2,
  PieChart,
  Layers,
  IndianRupee,
  AlertTriangle,
  Bookmark,
  Users,
  CheckCircle2
} from 'lucide-react';
import {
  LineTrendChart,
  DonutDistributionChart,
  BarMetricChart,
  EmptyChartState,
  CHART_COLORS
} from './AnalyticsCharts';

export default function AnalyticsOverviewTab({ summary }) {
  if (!summary) {
    return <EmptyChartState message="No overview analytics data loaded." height={300} />;
  }

  // 1. Prepare Time Series Data for Line Chart
  const timeSeriesData = (summary.timeSeries && summary.timeSeries.length > 0)
    ? summary.timeSeries
    : (summary.weeklyCirculation && summary.weeklyCirculation.length > 0)
      ? summary.weeklyCirculation.map(w => ({ label: w.day, issues: w.issues, returns: w.returns }))
      : [];

  // 2. Prepare Category Distribution for Donut Chart
  const categoryData = (summary.categories || []).map((c, idx) => ({
    label: c.category,
    value: c.copiesCount || c.booksCount || 0,
    color: CHART_COLORS[idx % CHART_COLORS.length]
  }));

  // 3. Prepare Inventory Status for Donut Chart
  const inventoryStatusData = [
    { label: 'Available', value: summary.availableCopies || 0, color: '#10b981' },
    { label: 'Issued / On Loan', value: summary.issuedCopies || 0, color: '#8b5cf6' },
    { label: 'Reserved', value: summary.reservedCopies || 0, color: '#f59e0b' },
    { label: 'In Transit / Repair', value: summary.inTransitCopies || 0, color: '#06b6d4' },
    { label: 'Damaged', value: summary.damagedCopies || 0, color: '#f97316' },
    { label: 'Lost', value: summary.lostCopies || 0, color: '#f43f5e' }
  ].filter(d => d.value > 0);

  // 4. Prepare Branch Share Data
  const branchShareData = (summary.branches || []).map(b => ({
    label: b.branch,
    sublabel: `${b.activeMembers || 0} active members`,
    value: b.borrowCount || 0
  }));

  return (
    <div className="space-y-6">
      {/* Primary Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Circulation Activity Trends */}
        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 size={18} className="text-purple-600 dark:text-purple-400" />
                Circulation Activity & Borrowing Trends
              </h3>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                {summary.utilizationRate || 0}% Catalog In Use
              </span>
            </div>
            <LineTrendChart
              data={timeSeriesData}
              series={[
                { key: 'issues', name: 'Issues (Checkouts)', color: '#8b5cf6' },
                { key: 'returns', name: 'Returns (Check-ins)', color: '#06b6d4' }
              ]}
              height={220}
            />
          </div>
        </div>

        {/* Catalog Category Breakdown */}
        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <PieChart size={18} className="text-cyan-500" />
                Catalog Holdings by Category
              </h3>
              <span className="text-[11px] font-bold text-slate-500">
                {summary.totalBooks || 0} Titles · {summary.totalCopies || 0} Copies
              </span>
            </div>
            <DonutDistributionChart
              data={categoryData}
              centerLabel="Holdings"
              size={180}
            />
          </div>
        </div>
      </div>

      {/* Secondary Analytics Row: Inventory Breakdown & Branch Share */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Physical Inventory Health Status */}
        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Layers size={18} className="text-emerald-500" />
              Physical Inventory Health & Status
            </h3>
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              {summary.availableCopies || 0} Available On Shelf
            </span>
          </div>
          <DonutDistributionChart
            data={inventoryStatusData}
            centerLabel="Total Copies"
            size={180}
          />
        </div>

        {/* Multi-Branch Circulation Share */}
        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 size={18} className="text-indigo-500" />
              Branch Circulation Volume
            </h3>
            <span className="text-[11px] font-bold text-slate-500">
              {summary.totalBranches || summary.branches?.length || 1} Registered Branches
            </span>
          </div>
          <BarMetricChart
            data={branchShareData}
            valueSuffix="loans"
            barColor="#6366f1"
          />
        </div>
      </div>

      {/* Operational Highlights Matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
            <Bookmark size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Reservations & Holds</p>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white font-mono">{summary.totalReservations || 0}</p>
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">{summary.pendingReservations || 0} pending queue</p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
            <AlertTriangle size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Overdue Risk Score</p>
            <p className="text-lg font-extrabold text-rose-600 dark:text-rose-400 font-mono">{summary.activeOverdues || 0}</p>
            <p className="text-[11px] text-slate-500">
              {summary.overdueSeverity?.overdue30plus || 0} severe (&gt;30d)
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
            <IndianRupee size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Fine Collection Rate</p>
            <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">{summary.fineCollectionRate || 0}%</p>
            <p className="text-[11px] text-slate-500">₹{(summary.outstandingFines || 0).toFixed(2)} pending</p>
          </div>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Member Base</p>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white font-mono">{summary.totalMembers || 0}</p>
            <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">{summary.activeMembers || 0} active borrowers</p>
          </div>
        </div>
      </div>
    </div>
  );
}
