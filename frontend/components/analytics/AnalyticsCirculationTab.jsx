'use client';
import React, { useState, useMemo } from 'react';
import { TrendingUp, AlertTriangle, CheckCircle, Search, Clock, IndianRupee, BookOpen } from 'lucide-react';
import { DonutDistributionChart, BarMetricChart, EmptyChartState } from './AnalyticsCharts';

export default function AnalyticsCirculationTab({
  reportData,
  isReportLoading
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const records = useMemo(() => {
    if (!reportData) return [];
    if (Array.isArray(reportData)) return reportData;
    if (Array.isArray(reportData.records)) return reportData.records;
    return [];
  }, [reportData]);

  // Derive summary metrics from records
  const totalCount = records.length;
  const activeCount = records.filter(r => r.status === 'issued' && new Date(r.dueDate) >= new Date()).length;
  const overdueCount = records.filter(r => r.status === 'issued' && new Date(r.dueDate) < new Date()).length;
  const returnedCount = records.filter(r => r.status === 'returned').length;
  const totalFines = records.reduce((acc, r) => acc + (Number(r.fineAmount) || 0), 0);
  const collectedFines = records.reduce((acc, r) => acc + (Number(r.finePaid) || 0), 0);

  // Derive Status Distribution
  const statusDistribution = [
    { label: 'Returned', value: returnedCount, color: '#10b981' },
    { label: 'Active (On Loan)', value: activeCount, color: '#8b5cf6' },
    { label: 'Overdue', value: overdueCount, color: '#f43f5e' }
  ].filter(d => d.value > 0);

  // Derive Top Borrowed Books from active records
  const topBooksMap = {};
  records.forEach(r => {
    const title = r.title || 'Unknown Title';
    if (!topBooksMap[title]) {
      topBooksMap[title] = { label: title, sublabel: r.category || 'General', value: 0 };
    }
    topBooksMap[title].value += 1;
  });
  const topBooksData = Object.values(topBooksMap)
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  // Filtered records
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      const matchSearch =
        (r.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.memberName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.isbn || '').toLowerCase().includes(searchTerm.toLowerCase());

      const isOverdue = r.status === 'issued' && new Date(r.dueDate) < new Date();
      let matchStatus = true;
      if (statusFilter === 'issued') matchStatus = r.status === 'issued' && !isOverdue;
      if (statusFilter === 'overdue') matchStatus = isOverdue;
      if (statusFilter === 'returned') matchStatus = r.status === 'returned';

      return matchSearch && matchStatus;
    });
  }, [records, searchTerm, statusFilter]);

  if (isReportLoading) {
    return (
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-12 text-center text-slate-400 text-xs font-semibold">
        Aggregating circulation data and ledger records...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Transactions</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 font-mono">{totalCount}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Active Loans</p>
          <p className="text-xl font-extrabold text-purple-600 mt-1 font-mono">{activeCount}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Returned</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-1 font-mono">{returnedCount}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Overdue</p>
          <p className="text-xl font-extrabold text-rose-600 mt-1 font-mono">{overdueCount}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-cyan-600 uppercase tracking-wider">Fines Generated</p>
          <p className="text-xl font-extrabold text-cyan-600 mt-1 font-mono">₹{totalFines.toFixed(2)}</p>
        </div>
      </div>

      {/* Visual Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp size={18} className="text-purple-600" />
              Loan Status Breakdown
            </h3>
            <span className="text-[11px] font-bold text-slate-500">Circulation Portfolio</span>
          </div>
          <DonutDistributionChart
            data={statusDistribution}
            centerLabel="Total Loans"
            size={180}
          />
        </div>

        <div className="bg-white dark:bg-[#111a30] p-6 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen size={18} className="text-indigo-600" />
              Most Circulated Titles in Filter
            </h3>
            <span className="text-[11px] font-bold text-slate-500">Demand Ranking</span>
          </div>
          <BarMetricChart
            data={topBooksData}
            valueSuffix="issues"
            barColor="#8b5cf6"
          />
        </div>
      </div>

      {/* Circulation Ledger Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
            Circulation Transaction Ledger ({filteredRecords.length})
          </h3>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search title, member, isbn..."
                className="h-8 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 outline-none w-48 sm:w-60 font-medium"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2.5 text-xs rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 font-bold outline-none cursor-pointer text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Statuses</option>
              <option value="issued">Active Loans</option>
              <option value="overdue">Overdue Loans</option>
              <option value="returned">Returned Loans</option>
            </select>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <EmptyChartState message="No circulation transaction records match your filters." height={180} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Title & Category</th>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Issued Date</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Fine (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecords.map((r) => {
                  const isOverdue = r.status === 'issued' && new Date(r.dueDate) < new Date();
                  const fineVal = Number(r.fineAmount) || 0;

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                        <div>{r.title}</div>
                        <div className="text-[10px] font-normal text-slate-400 font-mono">
                          {r.isbn ? `ISBN: ${r.isbn}` : ''} {r.category ? `· ${r.category}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        <div className="font-semibold">{r.memberName || 'Library Member'}</div>
                        <div className="text-[10px] text-slate-400">{r.memberEmail || ''}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-medium">
                        {r.branchName || 'Main Library'}
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-mono">
                        {r.issuedAt ? new Date(r.issuedAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        <span className={isOverdue ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                          {r.dueDate ? new Date(r.dueDate).toLocaleDateString() : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {isOverdue ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-rose-500/10 text-rose-600 border border-rose-500/20">
                            Overdue
                          </span>
                        ) : r.status === 'issued' ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-500/10 text-purple-600 border border-purple-500/20">
                            On Loan
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            Returned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold">
                        {fineVal > 0 ? (
                          <span className="text-rose-500">₹{fineVal.toFixed(2)}</span>
                        ) : (
                          <span className="text-slate-400">₹0.00</span>
                        )}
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
