import React from 'react';
import { Search } from 'lucide-react';

/**
 * KioskSearchView
 * Single Responsibility: Kiosk catalog lookup displaying book availability and physical location paths.
 */
export default function KioskSearchView({
  searchQuery,
  setSearchQuery,
  onSearchCatalog,
  isSearching,
  searchResults = []
}) {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      <form
        onSubmit={onSearchCatalog}
        className="bg-[#111827] border border-blue-500/40 p-6 rounded-3xl shadow-xl space-y-3"
      >
        <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
          <Search size={18} /> Library Catalog Search
        </h3>
        <div className="flex gap-3">
          <input
            type="text"
            autoFocus
            placeholder="Search by Title, Author, ISBN, Category..."
            className="flex-1 px-4 py-3 rounded-2xl bg-[#0a0f1d] border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            type="submit"
            disabled={isSearching}
            className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </div>
      </form>

      <div className="bg-[#111827] border border-white/10 rounded-3xl p-6 shadow-xl space-y-3">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          Search Results ({searchResults.length})
        </h4>
        {searchResults.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-white/10 rounded-2xl text-xs text-slate-500">
            Type a title or author above to search live catalog copies.
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {searchResults.map((b) => (
              <div key={b.id} className="py-3.5 flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-white">{b.title}</h5>
                  <p className="text-xs text-slate-400">
                    {b.author} • ISBN: {b.isbn} • {b.category || 'General'}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    b.availableCopies > 0
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                      : 'bg-rose-950 text-rose-400 border border-rose-800'
                  }`}
                >
                  {b.availableCopies > 0 ? `${b.availableCopies} Available` : 'All Copies Issued'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
