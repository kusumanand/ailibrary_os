import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2 } from 'lucide-react';

/**
 * Pagination Component
 * Single Responsibility: Renders server-side pagination controls including:
 * - Rows per page selector (10, 25, 50)
 * - Record count & page indicator
 * - Previous / Next & First / Last navigation buttons
 * - Numeric page buttons with active state and ellipsis
 * - Loading indicator
 */
export default function Pagination({
  page = 1,
  totalPages = 1,
  total = 0,
  limit = 10,
  onPageChange,
  onLimitChange,
  isLoading = false,
  itemName = 'records'
}) {
  const safeTotalPages = Math.max(1, totalPages || 1);
  const safePage = Math.min(Math.max(1, page || 1), safeTotalPages);

  // Calculate visible range: e.g. "Showing 1-10 of 45"
  const startItem = total === 0 ? 0 : (safePage - 1) * limit + 1;
  const endItem = Math.min(safePage * limit, total);

  // Compute numeric page pills to display
  const getPageNumbers = () => {
    const pages = [];
    if (safeTotalPages <= 5) {
      for (let i = 1; i <= safeTotalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always include page 1
      pages.push(1);

      if (safePage > 3) {
        pages.push('...');
      }

      const start = Math.max(2, safePage - 1);
      const end = Math.min(safeTotalPages - 1, safePage + 1);

      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) {
          pages.push(i);
        }
      }

      if (safePage < safeTotalPages - 2) {
        pages.push('...');
      }

      if (!pages.includes(safeTotalPages)) {
        pages.push(safeTotalPages);
      }
    }
    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <div className="p-4 border-t border-slate-100 dark:border-[#1e293b] flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
      {/* Left: Summary & Rows Per Page */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            value={limit}
            disabled={isLoading}
            onChange={(e) => onLimitChange && onLimitChange(Number(e.target.value))}
            className="bg-slate-50 dark:bg-[#111c44] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>

        <div className="h-4 w-[1px] bg-slate-200 dark:bg-slate-800 hidden sm:block" />

        <span>
          {total > 0 ? (
            <>
              Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{startItem}–{endItem}</span> of{' '}
              <span className="font-semibold text-slate-700 dark:text-slate-200">{total}</span> {itemName}
            </>
          ) : (
            `0 ${itemName}`
          )}
        </span>

        {isLoading && (
          <span className="inline-flex items-center gap-1.5 text-indigo-500 font-medium">
            <Loader2 size={13} className="animate-spin" />
            Loading...
          </span>
        )}
      </div>

      {/* Right: Page Navigation */}
      <div className="flex items-center gap-1.5">
        {/* Page Indicator */}
        <span className="text-xs text-slate-500 dark:text-slate-400 mr-2 hidden md:inline-block">
          Page <span className="font-semibold text-slate-700 dark:text-slate-200">{safePage}</span> of{' '}
          <span className="font-semibold text-slate-700 dark:text-slate-200">{safeTotalPages}</span>
        </span>

        {/* First Page */}
        <button
          type="button"
          disabled={safePage <= 1 || isLoading}
          onClick={() => onPageChange && onPageChange(1)}
          title="First Page"
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300 transition-colors"
        >
          <ChevronsLeft size={15} />
        </button>

        {/* Previous Page */}
        <button
          type="button"
          disabled={safePage <= 1 || isLoading}
          onClick={() => onPageChange && onPageChange(safePage - 1)}
          title="Previous Page"
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300 transition-colors"
        >
          <ChevronLeft size={15} />
        </button>

        {/* Page Numbers */}
        <div className="flex items-center gap-1 mx-1">
          {pageNumbers.map((p, idx) => {
            if (p === '...') {
              return (
                <span key={`ellipsis-${idx}`} className="px-2 py-1 text-xs text-slate-400 select-none">
                  ...
                </span>
              );
            }
            const isActive = p === safePage;
            return (
              <button
                key={`page-${p}`}
                type="button"
                disabled={isLoading}
                onClick={() => onPageChange && onPageChange(p)}
                className={`min-w-[28px] h-7 px-2 text-xs font-medium rounded-lg transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20 font-semibold'
                    : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        {/* Next Page */}
        <button
          type="button"
          disabled={safePage >= safeTotalPages || isLoading}
          onClick={() => onPageChange && onPageChange(safePage + 1)}
          title="Next Page"
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300 transition-colors"
        >
          <ChevronRight size={15} />
        </button>

        {/* Last Page */}
        <button
          type="button"
          disabled={safePage >= safeTotalPages || isLoading}
          onClick={() => onPageChange && onPageChange(safeTotalPages)}
          title="Last Page"
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-600 dark:text-slate-300 transition-colors"
        >
          <ChevronsRight size={15} />
        </button>
      </div>
    </div>
  );
}
