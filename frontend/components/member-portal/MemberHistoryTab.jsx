'use client';
import React from 'react';
import { Star } from 'lucide-react';

export default function MemberHistoryTab({
  readingHistory = { data: [], pagination: {} },
  setShowReviewModal,
  setReviewForm
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Completed Reading History</h3>
          <p className="text-xs text-slate-500 mt-0.5">Timeline of all returned library books with duration stats and review options</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Book Title</th>
              <th className="px-4 py-3">Author</th>
              <th className="px-4 py-3">Borrowed On</th>
              <th className="px-4 py-3">Returned On</th>
              <th className="px-4 py-3">Duration</th>
              <th className="px-4 py-3">My Rating / Review</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {(readingHistory.data || []).length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-slate-400">No completed reading history records yet.</td></tr>
            ) : (
              (readingHistory.data || []).map((h) => (
                <tr key={h.circulationId}>
                  <td className="px-4 py-3.5 font-bold text-slate-900 dark:text-white">{h.title}</td>
                  <td className="px-4 py-3 text-slate-500">{h.author}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(h.borrowDate).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-semibold">{new Date(h.returnDate).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">{h.readingDays || 1} Days</td>
                  <td className="px-4 py-3">
                    {h.myRating ? (
                      <span className="flex items-center gap-1 font-bold text-amber-500">
                        <Star size={12} className="fill-amber-400 text-amber-400" /> {h.myRating} / 5
                      </span>
                    ) : (
                      <span className="text-slate-400">Not rated</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        setShowReviewModal(h);
                        setReviewForm({ rating: h.myRating || 5, reviewTitle: h.myReviewTitle || '', reviewText: '' });
                      }}
                      className="px-3 py-1 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 hover:bg-amber-500/20"
                    >
                      {h.myRating ? 'Edit Review' : 'Rate & Review'}
                    </button>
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
