'use client';
import React, { useState, useEffect } from 'react';
import { BarChart3, Download, Building2, TrendingUp, TrendingDown, Clock, Users, DollarSign } from 'lucide-react';
import { api } from '../lib/api';

const REPORT_TABS = [
  { id: 'popular', label: 'Popular Titles', icon: TrendingUp, endpoint: '/analytics/reports/popular-books' },
  { id: 'least-used', label: 'Idle / Dead Stock', icon: TrendingDown, endpoint: '/analytics/reports/least-used-books' },
  { id: 'overdue', label: 'Delinquent Overdues', icon: Clock, endpoint: '/analytics/reports/overdue' },
  { id: 'members', label: 'Top Readers', icon: Users, endpoint: '/analytics/reports/members' },
  { id: 'fines', label: 'Fine Revenue', icon: DollarSign, endpoint: '/analytics/reports/fines' }
];

export default function AnalyticsModule({ activeTenant }) {
  const isStandardOrPremium = activeTenant?.tier !== 'basic';
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const [activeReportTab, setActiveReportTab] = useState('popular');
  const [reportData, setReportData] = useState(null);
  const [isReportLoading, setIsReportLoading] = useState(true);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const data = await api.get('/analytics/summary');
        setSummary(data);
      } catch (err) {
        setErrorMessage(err.message || 'Failed to load analytics');
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      setIsReportLoading(true);
      setReportError('');
      try {
        const tab = REPORT_TABS.find((t) => t.id === activeReportTab);
        const data = await api.get(tab.endpoint);
        setReportData(data);
      } catch (err) {
        setReportError(err.message || 'Failed to load report');
      } finally {
        setIsReportLoading(false);
      }
    })();
  }, [activeReportTab]);

  if (isLoading) {
    return <div className="text-slate-400 text-xs p-6 font-mono">Aggregating analytical telemetry...</div>;
  }

  if (errorMessage || !summary) {
    return <div className="text-rose-500 text-xs p-6 font-semibold">{errorMessage || 'No data recorded.'}</div>;
  }

  const maxWeeklyValue = Math.max(1, ...summary.weeklyCirculation.map((d) => Math.max(d.issues, d.returns)));

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Reporting & Analytics</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real circulation velocity, fine revenue audit & branch utilization comparisons
          </p>
        </div>
        <button
          className="btn btn-emerald text-xs rounded-xl"
          onClick={() => alert('Exporting Custom Analytics Report to PDF / CSV...')}
        >
          <Download size={15} /> Export Audit Report (PDF/CSV)
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="glass-card p-5">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Issues / Returns Today</span>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-2">
            {summary.dailyIssues} / {summary.dailyReturns}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Live from circulation kiosk</p>
        </div>

        <div className="glass-card p-5">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Fines Collected</span>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">
            ${summary.fineRevenueCollected.toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Cumulative settled balance</p>
        </div>

        <div className="glass-card p-5">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active Overdues</span>
          <div className="text-2xl font-black text-rose-500 mt-2">{summary.activeOverdues} Copies</div>
          <p className="text-[11px] text-rose-500 font-semibold mt-1">
            {summary.activeOverdues > 0 ? 'Requires follow-up' : 'All loans on time'}
          </p>
        </div>

        <div className="glass-card p-5">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active Branches</span>
          <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400 mt-2">{summary.totalBranches} Locations</div>
          <p className="text-[11px] text-slate-400 mt-1">Synced to database</p>
        </div>
      </div>

      {/* Graphs Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Circulation */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <BarChart3 size={18} className="text-indigo-500" /> Weekly Circulation Telemetry
            </h3>

            <div className="flex items-end justify-between h-[180px] border-b border-slate-200 dark:border-white/10 pb-3 pt-4 px-2">
              {summary.weeklyCirculation.map((bar, i) => (
                <div key={i} className="flex flex-col items-center gap-2 flex-1">
                  <div className="flex gap-1.5 items-end h-[130px]">
                    <div className="w-3 bg-indigo-600 rounded-t-sm" style={{ height: `${(bar.issues / maxWeeklyValue) * 100}%` }} title={`Issues: ${bar.issues}`} />
                    <div className="w-3 bg-cyan-400 rounded-t-sm" style={{ height: `${(bar.returns / maxWeeklyValue) * 100}%` }} title={`Returns: ${bar.returns}`} />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">{bar.day}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-4 mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-indigo-600 rounded-full" /> Issues</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-cyan-400 rounded-full" /> Returns</span>
          </div>
        </div>

        {/* Branch Utilization */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Building2 size={18} className="text-cyan-500" /> Branch Circulation Share
            </h3>

            {isStandardOrPremium ? (
              <div className="space-y-3">
                {summary.branches.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">No branch share data logged.</div>
                ) : (
                  summary.branches.map((b, idx) => (
                    <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex justify-between items-center text-xs">
                      <div>
                        <strong className="text-slate-900 dark:text-white text-sm">{b.branch}</strong>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">{b.activeMembers} Active Readers</p>
                      </div>
                      <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400 text-sm">{b.borrowShare}% Share</span>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400">
                Branch comparison metrics require Standard or Premium Plan.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reports Table Section */}
      <div className="glass-card p-6">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4">Detailed Analytical Reports</h3>

        <div className="flex gap-2 mb-5 flex-wrap">
          {REPORT_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                className={`btn text-xs rounded-xl ${activeReportTab === tab.id ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setActiveReportTab(tab.id)}
              >
                <Icon size={14} /> {tab.label}
              </button>
            );
          })}
        </div>

        {isReportLoading ? (
          <div className="py-8 text-center text-xs text-slate-400 font-mono">Fetching report dataset...</div>
        ) : reportError ? (
          <div className="py-6 text-center text-xs text-rose-500 font-semibold">{reportError}</div>
        ) : (
          <div className="overflow-x-auto">
            {activeReportTab === 'popular' && (
              <table className="custom-table">
                <thead><tr><th>Book Title</th><th>Author</th><th>Category</th><th>Total Borrows</th></tr></thead>
                <tbody>
                  {reportData?.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-xs text-slate-400">No circulation history yet.</td></tr>}
                  {reportData?.map((r) => (
                    <tr key={r.id}>
                      <td className="font-bold text-slate-900 dark:text-white">{r.title}</td>
                      <td className="text-slate-500 text-xs">{r.author}</td>
                      <td><span className="badge badge-basic">{r.category || 'General'}</span></td>
                      <td className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{r.borrowCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeReportTab === 'least-used' && (
              <table className="custom-table">
                <thead><tr><th>Book Title</th><th>Author</th><th>Catalog Date</th><th>Last Borrow Date</th></tr></thead>
                <tbody>
                  {reportData?.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-xs text-slate-400">All books are circulating actively.</td></tr>}
                  {reportData?.map((r) => (
                    <tr key={r.id}>
                      <td className="font-bold text-slate-900 dark:text-white">{r.title}</td>
                      <td className="text-slate-500 text-xs">{r.author}</td>
                      <td className="text-slate-500 text-xs">{new Date(r.addedAt).toLocaleDateString()}</td>
                      <td className="text-xs font-semibold">
                        {r.lastBorrowedAt ? (
                          <span className="text-amber-500">{new Date(r.lastBorrowedAt).toLocaleDateString()}</span>
                        ) : (
                          <span className="text-rose-500">Never Borrowed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeReportTab === 'overdue' && (
              <table className="custom-table">
                <thead><tr><th>Book Title</th><th>Delinquent Member</th><th>Due Date</th><th>Days Overdue</th><th>Fine Amount</th></tr></thead>
                <tbody>
                  {reportData?.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-xs text-slate-400">No overdue loans logged.</td></tr>}
                  {reportData?.map((r) => (
                    <tr key={r.id}>
                      <td className="font-bold text-slate-900 dark:text-white">{r.title}</td>
                      <td className="text-xs text-slate-500">{r.memberName} ({r.memberEmail})</td>
                      <td className="text-xs text-slate-500">{new Date(r.dueDate).toLocaleDateString()}</td>
                      <td className="font-bold text-rose-500 text-xs">{r.daysOverdue} Days</td>
                      <td className="font-mono font-bold text-xs">${r.fineAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeReportTab === 'members' && (
              <table className="custom-table">
                <thead><tr><th>Member Name</th><th>Email</th><th>Total Loans</th><th>Last Activity</th><th>Fines Owing</th></tr></thead>
                <tbody>
                  {reportData?.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-xs text-slate-400">No member activity recorded.</td></tr>}
                  {reportData?.map((r) => (
                    <tr key={r.id}>
                      <td className="font-bold text-slate-900 dark:text-white">{r.name}</td>
                      <td className="text-xs text-slate-500">{r.email}</td>
                      <td className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{r.totalBorrows}</td>
                      <td className="text-xs text-slate-500">{r.lastActivityAt ? new Date(r.lastActivityAt).toLocaleDateString() : 'Never'}</td>
                      <td className={`font-mono font-bold text-xs ${r.outstandingFines > 0 ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        ${r.outstandingFines.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeReportTab === 'fines' && reportData && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
                <div className="text-center p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03]">
                  <div className="text-xs text-slate-500 dark:text-slate-400 uppercase">Settled Fines</div>
                  <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">${reportData.totalCollected.toFixed(2)}</div>
                </div>
                <div className="text-center p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03]">
                  <div className="text-xs text-slate-500 dark:text-slate-400 uppercase">Outstanding Fines</div>
                  <div className="text-xl font-extrabold text-rose-500 mt-1">${reportData.totalOutstanding.toFixed(2)}</div>
                </div>
                <div className="text-center p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03]">
                  <div className="text-xs text-slate-500 dark:text-slate-400 uppercase">Records with Fines</div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{reportData.recordsWithFines}</div>
                </div>
                <div className="text-center p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03]">
                  <div className="text-xs text-slate-500 dark:text-slate-400 uppercase">Delinquent Borrowers</div>
                  <div className="text-xl font-extrabold text-amber-500 mt-1">{reportData.recordsWithOutstanding}</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
