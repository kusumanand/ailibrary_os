'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Download,
  Building2,
  TrendingUp,
  TrendingDown,
  Users,
  IndianRupee,
  Layers,
  AlertTriangle,
  BookOpen,
  FileText,
  ShieldCheck,
  UserCheck,
  Printer,
  RefreshCw,
  Lock
} from 'lucide-react';
import { api, downloadCsv } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import KpiCard from './ui/KpiCard';

// Modular SRP Tab Components
import AnalyticsOverviewTab from './analytics/AnalyticsOverviewTab';
import AnalyticsCirculationTab from './analytics/AnalyticsCirculationTab';
import AnalyticsInventoryTab from './analytics/AnalyticsInventoryTab';
import AnalyticsBooksTab from './analytics/AnalyticsBooksTab';
import AnalyticsMembersTab from './analytics/AnalyticsMembersTab';
import AnalyticsStaffTab from './analytics/AnalyticsStaffTab';
import AnalyticsBranchesTab from './analytics/AnalyticsBranchesTab';
import AnalyticsDigitalKioskTab from './analytics/AnalyticsDigitalKioskTab';
import AnalyticsAuditTab from './analytics/AnalyticsAuditTab';

const DATE_RANGES = [
  { value: 'today', label: 'Today' },
  { value: '7days', label: 'Last 7 Days' },
  { value: '30days', label: 'Last 30 Days' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'year', label: 'This Year' },
  { value: 'all_time', label: 'All-Time' },
  { value: 'custom', label: 'Custom Range' }
];

const NAVIGATION_TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'circulation', label: 'Circulation Reports', icon: TrendingUp },
  { id: 'inventory', label: 'Inventory & Shelves', icon: Layers },
  { id: 'books', label: 'Book Catalog', icon: BookOpen },
  { id: 'members', label: 'Member Directory', icon: Users },
  { id: 'staff', label: 'Staff Activity', icon: UserCheck },
  { id: 'branches', label: 'Branch Comparison', icon: Building2 },
  { id: 'digital_kiosk', label: 'Digital & Kiosk', icon: FileText },
  { id: 'audit', label: 'Audit Trail', icon: ShieldCheck }
];

export default function AnalyticsModule({ activeTenant }) {
  const { activeBranchId, isBranchLocked, activeBranchName, setActiveBranchId } = useBranch();
  const [activeTab, setActiveTab] = useState('overview');
  const [dateRange, setDateRange] = useState('30days');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [branchFilter, setBranchFilter] = useState('');

  const [branches, setBranches] = useState([]);
  const [summary, setSummary] = useState(null);
  const [reportData, setReportData] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    setBranchFilter(activeBranchId || '');
  }, [activeBranchId]);

  const effectiveBranch = isBranchLocked ? (activeBranchId || '') : (branchFilter !== undefined ? branchFilter : (activeBranchId || ''));

  // Load Master Branches
  useEffect(() => {
    (async () => {
      try {
        const bRes = await api.get('/branches').catch(() => []);
        if (Array.isArray(bRes)) setBranches(bRes);
        else if (bRes?.data && Array.isArray(bRes.data)) setBranches(bRes.data);
      } catch (err) {
        console.error('Failed loading branches:', err);
      }
    })();
  }, [activeBranchId]);

  // Fetch Overview Data
  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const queryParams = new URLSearchParams({ dateRange });
      if (dateRange === 'custom' && customStartDate) {
        queryParams.append('startDate', customStartDate);
        if (customEndDate) queryParams.append('endDate', customEndDate);
      }
      if (effectiveBranch) queryParams.append('branchId', effectiveBranch);

      const summaryRes = await api.get(`/analytics/overview?${queryParams.toString()}`);
      if (summaryRes) setSummary(summaryRes);
    } catch (err) {
      console.error('Failed loading overview:', err);
      setLoadError(err.message || 'Failed to load analytics overview');
    } finally {
      setIsLoading(false);
    }
  }, [dateRange, customStartDate, customEndDate, effectiveBranch]);

  // Load Specific Report Dataset based on activeTab
  const loadActiveReport = useCallback(async () => {
    if (activeTab === 'overview') return;
    setReportData(null);
    setIsReportLoading(true);
    try {
      let endpoint = '';
      const filterParams = new URLSearchParams({ dateRange });
      if (dateRange === 'custom' && customStartDate) {
        filterParams.append('startDate', customStartDate);
        if (customEndDate) filterParams.append('endDate', customEndDate);
      }
      if (effectiveBranch) filterParams.append('branchId', effectiveBranch);

      if (activeTab === 'circulation') endpoint = `/analytics/reports/circulation?${filterParams.toString()}`;
      if (activeTab === 'inventory') endpoint = `/analytics/reports/inventory?${effectiveBranch ? `branchId=${effectiveBranch}` : ''}`;
      if (activeTab === 'books') endpoint = `/analytics/reports/books-catalog?${effectiveBranch ? `branchId=${effectiveBranch}` : ''}`;
      if (activeTab === 'members') endpoint = `/analytics/reports/members-directory?${effectiveBranch ? `branchId=${effectiveBranch}` : ''}`;
      if (activeTab === 'staff') endpoint = `/analytics/reports/staff-activity?${effectiveBranch ? `branchId=${effectiveBranch}` : ''}`;
      if (activeTab === 'branches') endpoint = '/analytics/reports/branch-comparison';
      if (activeTab === 'digital_kiosk') endpoint = `/analytics/reports/digital-library?${effectiveBranch ? `branchId=${effectiveBranch}` : ''}`;
      if (activeTab === 'audit') endpoint = `/analytics/reports/audit?${effectiveBranch ? `branchId=${effectiveBranch}` : ''}`;

      if (endpoint) {
        const data = await api.get(endpoint);
        setReportData(data);
      }
    } catch (err) {
      console.error(`Failed loading ${activeTab} report:`, err);
    } finally {
      setIsReportLoading(false);
    }
  }, [activeTab, dateRange, customStartDate, customEndDate, effectiveBranch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadActiveReport();
  }, [loadActiveReport]);

  const handleBranchChange = (newBranch) => {
    setBranchFilter(newBranch);
    if (!isBranchLocked && setActiveBranchId) {
      setActiveBranchId(newBranch);
    }
  };

  // Export CSV Trigger
  const handleExportCsv = async () => {
    try {
      const queryParams = new URLSearchParams({ report: activeTab, dateRange });
      if (dateRange === 'custom' && customStartDate) {
        queryParams.append('startDate', customStartDate);
        if (customEndDate) queryParams.append('endDate', customEndDate);
      }
      if (effectiveBranch) queryParams.append('branchId', effectiveBranch);

      await downloadCsv(
        `/analytics/export/csv?${queryParams.toString()}`,
        `analytics_report_${activeTab}_${new Date().toISOString().slice(0, 10)}.csv`
      );
    } catch (err) {
      alert(err.message || 'Failed to export analytics CSV');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-20 bg-slate-100 dark:bg-[#111a30] rounded-2xl animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-100 dark:bg-[#111a30] rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-slate-100 dark:bg-[#111a30] rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-8 bg-white dark:bg-[#111a30] rounded-2xl border border-rose-200 dark:border-rose-900/30 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
          <AlertTriangle size={24} />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Unable to Load Reports & Analytics</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">{loadError}</p>
        <button
          onClick={loadOverview}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs inline-flex items-center gap-1.5 transition"
        >
          <RefreshCw size={14} /> Retry Loading
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm print:hidden">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <BarChart3 className="text-purple-600 dark:text-purple-400" size={24} />
            Reports & Analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time circulation trends, inventory health breakdown, branch performance comparison, and reporting analytics
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap sm:flex-nowrap">
          {/* Date Range Selector */}
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="h-9 px-3 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-bold text-slate-800 dark:text-slate-200 outline-none cursor-pointer whitespace-nowrap"
          >
            {DATE_RANGES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>

          {/* Custom Date Inputs */}
          {dateRange === 'custom' && (
            <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="h-9 px-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-medium text-slate-800 dark:text-slate-200 outline-none"
              />
              <span className="text-xs text-slate-400 font-bold">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="h-9 px-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-medium text-slate-800 dark:text-slate-200 outline-none"
              />
            </div>
          )}

          {/* Branch Context Selector */}
          {isBranchLocked ? (
            <div className="h-9 px-3 rounded-xl text-xs border border-purple-200 dark:border-purple-900/40 bg-purple-500/10 font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5 whitespace-nowrap">
              <Lock size={12} /> {activeBranchName}
            </div>
          ) : branches.length > 1 ? (
            <select
              value={effectiveBranch}
              onChange={(e) => handleBranchChange(e.target.value)}
              className="h-9 px-3 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] font-bold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
            >
              <option value="">All Branches</option>
              {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          ) : null}

          {/* Print Button */}
          <button
            onClick={handlePrint}
            title="Print Report"
            className="h-9 px-3 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition flex items-center gap-1.5 shadow-xs shrink-0"
          >
            <Printer size={14} /> Print
          </button>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCsv}
            className="h-9 px-3.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition flex items-center gap-1.5 shadow-sm shrink-0"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI Summary Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard
          label="Issues (Period)"
          value={summary?.dailyIssues || 0}
          subtitle="Circulation loans"
          icon={TrendingUp}
          color="text-indigo-500"
        />
        <KpiCard
          label="Returns (Period)"
          value={summary?.dailyReturns || 0}
          subtitle="Checked in"
          icon={TrendingDown}
          color="text-emerald-500"
        />
        <KpiCard
          label="Active Overdues"
          value={summary?.activeOverdues || 0}
          subtitle="Action required"
          highlight={Boolean(summary?.activeOverdues > 0)}
          badge={summary?.activeOverdues > 0 ? 'Urgent' : 'Clear'}
          badgeColor={summary?.activeOverdues > 0 ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20' : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'}
          icon={AlertTriangle}
          color="text-rose-500"
        />
        <KpiCard
          label="Total Copies"
          value={summary?.totalCopies || 0}
          subtitle={`${summary?.availableCopies || 0} available`}
          icon={Layers}
          color="text-purple-500"
        />
        <KpiCard
          label="Fines Collected"
          value={`₹${(summary?.finesCollected || 0).toFixed(2)}`}
          subtitle="Revenue settlement"
          icon={IndianRupee}
          color="text-cyan-500"
        />
        <KpiCard
          label="Active Members"
          value={summary?.activeMembers || 0}
          subtitle={`${summary?.totalMembers || 0} enrolled`}
          icon={Users}
          color="text-amber-500"
        />
      </div>

      {/* Reports Navigation Bar */}
      <div className="flex flex-wrap items-center gap-1 bg-white dark:bg-[#111a30] p-1.5 rounded-2xl border border-slate-200 dark:border-[#1e293b] text-xs font-bold shadow-xs overflow-x-auto print:hidden">
        {NAVIGATION_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${activeTab === t.id ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Render Active Tab Component */}
      {activeTab === 'overview' && (
        <AnalyticsOverviewTab summary={summary} />
      )}

      {activeTab === 'circulation' && (
        <AnalyticsCirculationTab
          reportData={reportData}
          isReportLoading={isReportLoading}
        />
      )}

      {activeTab === 'inventory' && (
        <AnalyticsInventoryTab
          reportData={reportData}
          isReportLoading={isReportLoading}
        />
      )}

      {activeTab === 'books' && (
        <AnalyticsBooksTab
          reportData={reportData}
          isReportLoading={isReportLoading}
        />
      )}

      {activeTab === 'members' && (
        <AnalyticsMembersTab
          reportData={reportData}
          isReportLoading={isReportLoading}
        />
      )}

      {activeTab === 'staff' && (
        <AnalyticsStaffTab
          reportData={reportData}
          isReportLoading={isReportLoading}
        />
      )}

      {activeTab === 'branches' && (
        <AnalyticsBranchesTab
          reportData={reportData}
          isReportLoading={isReportLoading}
        />
      )}

      {activeTab === 'digital_kiosk' && (
        <AnalyticsDigitalKioskTab
          reportData={reportData}
          isReportLoading={isReportLoading}
        />
      )}

      {activeTab === 'audit' && (
        <AnalyticsAuditTab
          reportData={reportData}
          isReportLoading={isReportLoading}
        />
      )}
    </div>
  );
}
