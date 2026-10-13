'use client';
import React from 'react';
import {
  Clock,
  BookOpen,
  ArrowRight,
  Sparkles,
  Star,
  Heart,
  IndianRupee,
  RefreshCw
} from 'lucide-react';

export default function MemberOverviewTab({
  dashboardData,
  recentDigitalReads = [],
  loans = [],
  metrics = { unpaidFines: 0 },
  recommendations = [],
  wishlist = [],
  setActiveTab,
  onNavigate,
  handleRenewBook,
  renewingLoanId = null,
  handleToggleWishlist
}) {
  return (
    <div className="space-y-6">
      {/* Due Soon Warning Callout */}
      {dashboardData?.dueSoonLoans && dashboardData.dueSoonLoans.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shrink-0">
              <Clock size={18} />
            </div>
            <div>
              <h4 className="font-bold text-xs text-amber-800 dark:text-amber-300">Books Due Soon for Return or Renewal</h4>
              <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5">
                {dashboardData.dueSoonLoans.map(l => `"${l.title}" (${l.daysRemaining} days left)`).join(', ')}
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('loans')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-600 text-white hover:bg-amber-500 whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            Manage Loans →
          </button>
        </div>
      )}

      {/* Continue Reading Section */}
      {recentDigitalReads.length > 0 && (
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-5 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <h3 className="font-extrabold text-xs text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <BookOpen size={14} className="text-cyan-500" /> Continue Reading (Digital E-Books)
            </h3>
            <button onClick={() => onNavigate('digital_library')} className="text-xs font-bold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer">
              All E-Books →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recentDigitalReads.map((read) => {
              const progressPct = read.totalPages ? Math.round((read.currentPage / read.totalPages) * 100) : 0;
              return (
                <div key={read.id} className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-14 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg overflow-hidden shrink-0 flex items-center justify-center font-bold text-indigo-400 text-xs border border-indigo-200 dark:border-indigo-800/40">
                      {read.coverUrl ? <img src={read.coverUrl} alt={read.title} className="w-full h-full object-cover" /> : read.title.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h5 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{read.title}</h5>
                      <p className="text-[10px] text-slate-500 line-clamp-1">{read.author}</p>
                      <p className="text-[10px] text-cyan-600 dark:text-cyan-400 font-bold mt-1">Page {read.currentPage || 1} of {read.totalPages || '?'}</p>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-cyan-500 h-full rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-400">{progressPct}% completed</span>
                      <button
                        onClick={() => onNavigate('digital_library')}
                        className="font-bold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        Resume <ArrowRight size={10} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Loans Card */}
        <div className="lg:col-span-2 bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <BookOpen size={16} className="text-indigo-600" /> Currently Borrowed Books ({loans.filter(l => l.status === 'issued' || l.status === 'overdue').length})
            </h3>
            <button
              onClick={() => setActiveTab('loans')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              View All ({loans.length}) →
            </button>
          </div>

          {loans.filter(l => l.status === 'issued' || l.status === 'overdue').length === 0 ? (
            <div className="py-10 text-center text-slate-500 dark:text-slate-400 space-y-2">
              <BookOpen size={28} className="mx-auto text-slate-400 dark:text-slate-500" />
              <p className="font-semibold text-xs text-slate-700 dark:text-slate-300">No books currently borrowed.</p>
              <button onClick={() => onNavigate('books')} className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500">
                Discover Catalog
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {loans.filter(l => l.status === 'issued' || l.status === 'overdue').slice(0, 4).map((l) => (
                <div key={l.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-14 bg-slate-100 dark:bg-[#0b1329] rounded-lg overflow-hidden shrink-0 border border-slate-200 dark:border-slate-800 flex items-center justify-center font-bold text-slate-400 text-xs">
                      {l.coverUrl ? <img src={l.coverUrl} alt={l.title} className="w-full h-full object-cover" /> : l.title.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{l.title}</h4>
                      <p className="text-[11px] text-slate-500">{l.author}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          l.daysRemaining < 0 ? 'bg-rose-500/10 text-rose-600' :
                          l.daysRemaining <= 3 ? 'bg-amber-500/10 text-amber-600' :
                          'bg-emerald-500/10 text-emerald-600'
                        }`}>
                          {l.daysRemaining < 0 ? `Overdue by ${Math.abs(l.daysRemaining)} days` : `Due in ${l.daysRemaining} days`}
                        </span>
                        <span className="text-[10px] text-slate-400">Due: {new Date(l.dueDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  {l.renewCount >= 3 ? (
                    <span className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-400 shrink-0 border border-slate-200 dark:border-slate-700">
                      Cap Reached (3/3)
                    </span>
                  ) : (
                    <button
                      onClick={() => handleRenewBook(l.id)}
                      disabled={renewingLoanId === l.id}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shrink-0 shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw size={12} className={renewingLoanId === l.id ? 'animate-spin' : ''} />
                      {renewingLoanId === l.id ? 'Renewing...' : `Renew (${l.renewCount || 0}/3)`}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Digital Reader Jump & Fines Summary */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 border border-indigo-500/30 p-6 rounded-3xl space-y-3 text-white shadow-xl">
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase tracking-wider">
              <BookOpen size={15} /> DRM Digital Library
            </div>
            <h4 className="font-black text-sm text-white">Instant E-Books & Interactive Reading</h4>
            <p className="text-xs text-slate-200">Read catalog titles with highlights, night mode, bookmarks, and automated progress saving.</p>
            <button
              onClick={() => onNavigate('digital_library')}
              className="w-full py-2.5 rounded-xl text-xs font-bold bg-white text-indigo-900 hover:bg-slate-100 shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              Open Digital Reader <ArrowRight size={14} />
            </button>
          </div>

          <div className="bg-white dark:bg-[#111a30] p-5 rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-xs uppercase text-slate-500">Fine Balance</h4>
              <span className="font-mono font-black text-sm text-rose-600">₹{metrics.unpaidFines.toFixed(2)}</span>
            </div>
            <p className="text-[11px] text-slate-500">
              {metrics.unpaidFines > 0 ? 'Clear outstanding loan fines online using your library wallet balance.' : 'No outstanding fines on your account. Clear record!'}
            </p>
            <button
              onClick={() => setActiveTab('fines')}
              className="w-full py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 flex items-center justify-center gap-1.5"
            >
              <IndianRupee size={14} /> View Fines & Payments
            </button>
          </div>
        </div>
      </div>

      {/* Personalized Book Recommendations Section */}
      {recommendations.length > 0 && (
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                <Sparkles size={16} className="text-amber-500" /> Recommended for You
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Curated from your borrowing history and favorite categories</p>
            </div>
            <button onClick={() => onNavigate('books')} className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
              Browse Catalog →
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {recommendations.map((book) => {
              const isInWishlist = wishlist.some(w => w.bookId === book.id);
              return (
                <div key={book.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-2 hover:border-indigo-500/40 transition">
                  <div className="space-y-2">
                    <div className="w-full h-32 bg-slate-200 dark:bg-slate-800 rounded-xl overflow-hidden flex items-center justify-center font-bold text-slate-400 text-xs">
                      {book.coverUrl ? <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" /> : book.title.charAt(0)}
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{book.title}</h5>
                      <p className="text-[10px] text-slate-500 line-clamp-1">{book.author}</p>
                      <div className="flex items-center justify-between mt-1 text-[10px]">
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">{book.category}</span>
                        <span className="flex items-center gap-0.5 font-bold text-amber-500">
                          <Star size={10} className="fill-amber-400 text-amber-400" /> {book.avgRating || 4.5}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      onClick={() => handleToggleWishlist(book.id)}
                      className={`p-1.5 rounded-lg transition ${isInWishlist ? 'text-rose-500 bg-rose-500/10' : 'text-slate-400 hover:text-rose-500'}`}
                      title={isInWishlist ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    >
                      <Heart size={14} className={isInWishlist ? 'fill-rose-500' : ''} />
                    </button>
                    {book.isDigital ? (
                      <button
                        onClick={() => onNavigate('digital_library')}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-cyan-600 text-white hover:bg-cyan-500"
                      >
                        Read E-Book
                      </button>
                    ) : (
                      <button
                        onClick={() => onNavigate('books')}
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-indigo-600 text-white hover:bg-indigo-500"
                      >
                        View Book
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
