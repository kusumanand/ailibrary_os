'use client';
import React from 'react';
import { Search, Bookmark } from 'lucide-react';

export default function MemberWishlistTab({
  wishlist = [],
  onNavigate,
  handleRemoveWishlist
}) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-white dark:bg-[#111a30] p-5 rounded-3xl border border-slate-200 dark:border-[#1e293b]">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">My Saved Wishlist ({wishlist.length})</h3>
          <p className="text-xs text-slate-500 mt-0.5">Keep track of upcoming reads and check copy availability in real-time</p>
        </div>
        <button onClick={() => onNavigate('books')} className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1.5">
          <Search size={14} /> Browse More Books
        </button>
      </div>

      {wishlist.length === 0 ? (
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-12 text-center text-slate-500 dark:text-slate-400 space-y-3 border border-slate-300 dark:border-[#2e3c59]">
          <Bookmark size={36} className="mx-auto text-slate-400 dark:text-slate-500" />
          <p className="font-bold text-slate-700 dark:text-slate-300">Your wishlist is currently empty.</p>
          <p className="text-xs text-slate-600 dark:text-slate-400">Save books from the catalog to easily track and borrow them later.</p>
          <button onClick={() => onNavigate('books')} className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500">
            Explore Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {wishlist.map((item) => (
            <div key={item.wishlistId} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] p-4 flex flex-col justify-between space-y-3 shadow-xs hover:border-indigo-500/30 transition-all">
              <div className="space-y-2">
                <div className="w-full h-40 bg-slate-100 dark:bg-[#0b1329] rounded-xl overflow-hidden flex items-center justify-center font-bold text-slate-400 text-sm">
                  {item.coverUrl ? <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover" /> : item.title}
                </div>
                <div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white line-clamp-1">{item.title}</h4>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{item.author}</p>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-semibold">{item.category}</span>
                  <span className={`font-bold ${item.availableCopies > 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {item.availableCopies > 0 ? `${item.availableCopies} available` : 'Reserved'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  onClick={() => handleRemoveWishlist(item.bookId)}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-700"
                >
                  Remove
                </button>
                <button
                  onClick={() => onNavigate(item.isDigital ? 'digital_library' : 'books')}
                  className="px-3 py-1 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500"
                >
                  {item.isDigital ? 'Read Online' : 'View in Catalog'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
