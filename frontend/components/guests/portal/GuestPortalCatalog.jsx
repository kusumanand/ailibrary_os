import React from 'react';
import { Search, Filter, BookOpen, BookMarked, CheckCircle2, ChevronRight } from 'lucide-react';

/**
 * GuestPortalCatalog
 * Single Responsibility: Public catalog browse, search, category/availability filters, and pagination.
 */
export default function GuestPortalCatalog({
  books = [],
  categories = [],
  catalogSearch,
  setCatalogSearch,
  selectedCategory,
  setSelectedCategory,
  selectedAvailability,
  setSelectedAvailability,
  selectedSort,
  setSelectedSort,
  pagination,
  page,
  fetchCatalog,
  openBookDetails
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Public Book Catalog</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Search, filter, and inspect physical copy availability across all branches.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="input-field pl-10 py-2 rounded-xl text-xs"
              placeholder="Search title, author, ISBN..."
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-3 text-xs">
        <span className="font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
          <Filter size={14} /> Filters:
        </span>

        {/* Category Filter */}
        <select
          className="input-field py-1.5 px-3 rounded-xl text-xs w-auto"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.category} value={cat.category}>
              {cat.category} ({cat.count})
            </option>
          ))}
        </select>

        {/* Availability Filter */}
        <select
          className="input-field py-1.5 px-3 rounded-xl text-xs w-auto"
          value={selectedAvailability}
          onChange={(e) => setSelectedAvailability(e.target.value)}
        >
          <option value="All">All Availability</option>
          <option value="available">Available Now</option>
          <option value="unavailable">Issued / Out</option>
        </select>

        {/* Sort By */}
        <select
          className="input-field py-1.5 px-3 rounded-xl text-xs w-auto ml-auto"
          value={selectedSort}
          onChange={(e) => setSelectedSort(e.target.value)}
        >
          <option value="title">Sort by Title</option>
          <option value="author">Sort by Author</option>
          <option value="year">Sort by Year</option>
          <option value="created">Sort by Date Added</option>
        </select>
      </div>

      {/* Book Cards Grid */}
      {books.length === 0 ? (
        <div className="glass-card p-12 rounded-3xl text-center border border-slate-200 dark:border-white/10 space-y-3">
          <BookMarked size={40} className="mx-auto text-slate-400" />
          <h3 className="text-base font-bold">No public books found</h3>
          <p className="text-xs text-slate-500">Try clearing or adjusting your search filters.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
            <div
              key={book.id}
              onClick={() => openBookDetails(book.id)}
              className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 hover:border-indigo-500/40 transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                    <BookOpen size={20} />
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10">
                    {book.isbn}
                  </span>
                </div>

                <h3 className="text-sm font-bold leading-snug group-hover:text-indigo-500 transition-colors line-clamp-2">
                  {book.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">by {book.author}</p>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                  <span className="bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-white/5 font-semibold text-slate-600 dark:text-slate-400">
                    {book.category || 'General'}
                  </span>
                  {book.publishYear && (
                    <span className="bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-white/5 text-slate-500">
                      {book.publishYear}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
                <span className={`badge ${parseInt(book.availableCopies || 0, 10) > 0 ? 'badge-basic' : 'badge-warning'}`}>
                  <CheckCircle2 size={12} /> {book.availableCopies || 0} Available
                </span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
                  Details <ChevronRight size={14} />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 pt-4">
          <button
            disabled={page <= 1}
            onClick={() => fetchCatalog(page - 1)}
            className="btn btn-secondary text-xs px-3 py-1.5 rounded-xl disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs font-semibold px-3 text-slate-500">
            Page {page} of {pagination.totalPages}
          </span>
          <button
            disabled={page >= pagination.totalPages}
            onClick={() => fetchCatalog(page + 1)}
            className="btn btn-secondary text-xs px-3 py-1.5 rounded-xl disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
