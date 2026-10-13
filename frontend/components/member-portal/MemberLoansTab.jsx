'use client';
import React from 'react';
import { Search, RefreshCw } from 'lucide-react';

export default function MemberLoansTab({
  loans = [],
  onNavigate,
  handleRenewBook,
  renewingLoanId = null
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">My Borrowed Books & Loan Ledger</h3>
          <p className="text-xs text-slate-500 mt-0.5">Manage current loans, review return due dates, and extend borrowings up to 3 times</p>
        </div>
        <button onClick={() => onNavigate('books')} className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1">
          <Search size={13} /> Discover More Books
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Book & Author</th>
              <th className="px-4 py-3">Barcode</th>
              <th className="px-4 py-3">Borrowed On</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3">Days Left</th>
              <th className="px-4 py-3">Renewals</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loans.length === 0 ? (
              <tr><td colSpan={8} className="py-10 text-center text-slate-400">No borrowing records found.</td></tr>
            ) : (
              loans.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/60 dark:hover:bg-[#16203a] transition-colors">
                  <td className="px-4 py-3.5 max-w-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-12 bg-slate-100 dark:bg-[#0b1329] rounded-lg overflow-hidden shrink-0 border flex items-center justify-center font-bold text-slate-400 text-xs">
                        {l.coverUrl ? <img src={l.coverUrl} alt={l.title} className="w-full h-full object-cover" /> : l.title.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white line-clamp-1">{l.title}</p>
                        <p className="text-[11px] text-slate-500">{l.author}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-indigo-600 dark:text-indigo-400 font-semibold">{l.barcode || 'BAR-98214'}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(l.issuedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{new Date(l.dueDate).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {l.status === 'returned' ? (
                      <span className="text-slate-400">Returned</span>
                    ) : (
                      <span className={`font-bold ${l.daysRemaining < 0 ? 'text-rose-600' : l.daysRemaining <= 3 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {l.daysRemaining < 0 ? `${Math.abs(l.daysRemaining)}d Overdue` : `${l.daysRemaining}d Left`}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-semibold">{l.renewCount || 0} / 3</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      l.status === 'returned' ? 'bg-slate-100 text-slate-600' :
                      l.daysRemaining < 0 || l.status === 'overdue' ? 'bg-rose-100 text-rose-700' :
                      'bg-emerald-100 text-emerald-700'
                    }`}>
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {l.status !== 'returned' && (
                      (l.renewCount >= 3) ? (
                        <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700">
                          Cap Reached (3/3)
                        </span>
                      ) : (
                        <button
                          onClick={() => handleRenewBook(l.id)}
                          disabled={renewingLoanId === l.id}
                          className="px-3 py-1 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition flex items-center gap-1.5 inline-flex cursor-pointer shadow-xs disabled:opacity-50"
                        >
                          <RefreshCw size={12} className={renewingLoanId === l.id ? 'animate-spin' : ''} />
                          {renewingLoanId === l.id ? 'Renewing...' : 'Renew (+14d)'}
                        </button>
                      )
                    )}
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
