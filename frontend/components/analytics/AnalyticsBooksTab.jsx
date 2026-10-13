'use client';
import React from 'react';
import { TrendingUp, Clock, BookOpen, Star, AlertCircle } from 'lucide-react';
import { BarMetricChart, EmptyChartState } from './AnalyticsCharts';

export default function AnalyticsBooksTab({
  reportData,
  isReportLoading
}) {
  if (isReportLoading) {
    return (
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-12 text-center text-slate-400 text-xs font-semibold">
        Calculating book demand ranking and dead stock analytics...
      </div>
    );
  }

  const popularBooks = reportData?.popularBooks || [];
  const deadStockBooks = reportData?.deadStockBooks || [];

  // Popular books for Bar Chart
  const popularBarData = popularBooks.slice(0, 6).map(b => ({
    label: b.title,
    sublabel: `${b.author || 'Author'} · ${b.category || 'General'}`,
    value: b.issuesCount || 0
  }));

  return (
    <div className="space-y-6">
      {/* Top Demand Visual Chart & Ranking Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="text-purple-600" size={18} />
                Most Issued Titles
              </h3>
              <span className="text-[11px] font-bold text-slate-500">Circulation Volume</span>
            </div>
            <BarMetricChart
              data={popularBarData}
              valueSuffix="loans"
              barColor="#8b5cf6"
            />
          </div>
        </div>

        {/* Popular Books Detailed Table */}
        <div className="lg:col-span-2 bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Star className="text-amber-500" size={16} /> Catalog Popularity & Demand Index
            </h3>
            <span className="text-xs font-bold text-slate-500">{popularBooks.length} Ranked Titles</span>
          </div>

          {popularBooks.length === 0 ? (
            <EmptyChartState message="No circulation history recorded for book rankings yet." height={180} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs align-middle">
                <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                  <tr>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Author</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Issues</th>
                    <th className="px-4 py-3">Holds</th>
                    <th className="px-4 py-3">Popularity</th>
                    <th className="px-4 py-3">Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {popularBooks.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                      <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{b.title}</td>
                      <td className="px-4 py-3 text-slate-500">{b.author}</td>
                      <td className="px-4 py-3 text-slate-500">{b.category || 'General'}</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-white">{b.issuesCount || 0}</td>
                      <td className="px-4 py-3 font-mono text-purple-600 font-semibold">{b.reservationsCount || 0}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 whitespace-nowrap">
                          ★ {b.popularityScore || 0} PTS
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-600">{b.availableCopies || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Dead Stock & Low Turnover Titles */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Clock size={16} /> Dead Stock & Low Turnover Titles (&gt; 90 Days Unborrowed)
          </h3>
          <span className="text-xs font-bold text-slate-500">{deadStockBooks.length} Low Demand Titles</span>
        </div>

        {deadStockBooks.length === 0 ? (
          <EmptyChartState message="No dead stock or stagnant inventory detected in the catalog." height={150} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs align-middle">
              <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Catalog Stock</th>
                  <th className="px-4 py-3">Added Date</th>
                  <th className="px-4 py-3">Last Borrowed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {deadStockBooks.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{b.title}</td>
                    <td className="px-4 py-3 text-slate-500">{b.author}</td>
                    <td className="px-4 py-3 text-slate-500">{b.category || 'General'}</td>
                    <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300 font-bold">{b.stockCopies ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono">{b.addedAt ? new Date(b.addedAt).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-3 text-rose-500 font-medium font-mono">
                      {b.lastBorrowedAt ? new Date(b.lastBorrowedAt).toLocaleDateString() : 'Never Borrowed'}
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
