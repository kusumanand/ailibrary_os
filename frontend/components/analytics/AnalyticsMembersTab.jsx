'use client';
import React, { useState, useMemo } from 'react';
import { Users, UserCheck, AlertTriangle, IndianRupee, Search, BookOpen } from 'lucide-react';
import { BarMetricChart, EmptyChartState } from './AnalyticsCharts';

export default function AnalyticsMembersTab({
  reportData,
  isReportLoading
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const members = useMemo(() => {
    if (!reportData) return [];
    if (Array.isArray(reportData)) return reportData;
    if (Array.isArray(reportData.members)) return reportData.members;
    return [];
  }, [reportData]);

  const totalMembers = members.length;
  const activeMembers = members.filter(m => (Number(m.totalBorrows) || 0) > 0).length;
  const totalFinesDue = members.reduce((acc, m) => acc + (Number(m.outstandingFines) || 0), 0);
  const totalBorrowsAll = members.reduce((acc, m) => acc + (Number(m.totalBorrows) || 0), 0);

  // Top Active Readers for Bar Chart
  const topBorrowersData = members.slice(0, 5).map(m => ({
    label: m.name || 'Member',
    sublabel: m.email || m.branchName || 'Enrolled Member',
    value: Number(m.totalBorrows) || 0
  }));

  const filteredMembers = useMemo(() => {
    return members.filter(m => {
      const q = searchTerm.toLowerCase();
      return (
        (m.name || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q) ||
        (m.branchName || '').toLowerCase().includes(q)
      );
    });
  }, [members, searchTerm]);

  if (isReportLoading) {
    return (
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-12 text-center text-slate-400 text-xs font-semibold">
        Aggregating member activity and borrowing engagement...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Members</p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1 font-mono">{totalMembers}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Active Borrowers</p>
          <p className="text-xl font-extrabold text-purple-600 mt-1 font-mono">{activeMembers}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-cyan-600 uppercase tracking-wider">Total Borrows Logged</p>
          <p className="text-xl font-extrabold text-cyan-600 mt-1 font-mono">{totalBorrowsAll}</p>
        </div>
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider">Outstanding Fines</p>
          <p className="text-xl font-extrabold text-rose-600 mt-1 font-mono">₹{totalFinesDue.toFixed(2)}</p>
        </div>
      </div>

      {/* Top Borrowers Ranking */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <UserCheck className="text-purple-600" size={18} />
            Top Active Borrowers Leaderboard
          </h3>
          <span className="text-[11px] font-bold text-slate-500">Circulation Engagement</span>
        </div>
        <BarMetricChart
          data={topBorrowersData}
          valueSuffix="borrows"
          barColor="#8b5cf6"
        />
      </div>

      {/* Full Members Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Users className="text-purple-600" size={16} /> Member Engagement Directory ({filteredMembers.length})
          </h3>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search member name or email..."
              className="h-8 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 outline-none w-56 sm:w-64 font-medium"
            />
          </div>
        </div>

        {filteredMembers.length === 0 ? (
          <EmptyChartState message="No member activity records match your search." height={150} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Member Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Enrolled Since</th>
                  <th className="px-4 py-3">Total Borrows</th>
                  <th className="px-4 py-3">Last Activity</th>
                  <th className="px-4 py-3">Outstanding Fines</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{m.name}</td>
                    <td className="px-4 py-3 text-slate-500">{m.email}</td>
                    <td className="px-4 py-3 text-slate-500 font-medium">{m.branchName || 'Main Library'}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono">
                      {m.registeredAt ? new Date(m.registeredAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-purple-600 dark:text-purple-400">
                      {m.totalBorrows || 0}
                    </td>
                    <td className="px-4 py-3 text-slate-500 font-mono">
                      {m.lastActivityAt ? new Date(m.lastActivityAt).toLocaleDateString() : 'Inactive'}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold">
                      {(Number(m.outstandingFines) || 0) > 0 ? (
                        <span className="text-rose-500">₹{(Number(m.outstandingFines) || 0).toFixed(2)}</span>
                      ) : (
                        <span className="text-slate-400">₹0.00</span>
                      )}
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
