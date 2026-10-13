import React from 'react';
import { BookOpen, Info, Plus, Printer, Pencil, Archive, Clock } from 'lucide-react';

/**
 * BookCatalogTable
 * Single Responsibility: Renders the book catalog table, stock badges, and row action triggers.
 */
export default function BookCatalogTable({
  books = [],
  isLoading = false,
  searchQuery,
  selectedCategory,
  selectedBranch,
  canCreate,
  canUpdate,
  canScan,
  canDelete,
  activeRole = '',
  onClearFilters,
  onOpenAddModal,
  onSelectBook,
  onOpenAddCopy,
  onOpenPrint,
  onOpenEdit,
  onArchive
}) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm overflow-hidden p-6 space-y-4">
        <div className="h-5 w-48 rounded-lg skeleton-shimmer" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-slate-800/50 last:border-none">
            <div className="flex items-center gap-3">
              <div className="w-9 h-12 rounded-lg skeleton-shimmer shrink-0" />
              <div className="space-y-2">
                <div className="h-4 w-52 rounded-md skeleton-shimmer" />
                <div className="h-3 w-32 rounded-md skeleton-shimmer" />
              </div>
            </div>
            <div className="h-4 w-24 rounded-md skeleton-shimmer hidden sm:block" />
            <div className="h-4 w-20 rounded-md skeleton-shimmer hidden md:block" />
            <div className="h-7 w-24 rounded-xl skeleton-shimmer" />
          </div>
        ))}
      </div>
    );
  }

  if (books.length === 0) {
    return (
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-300 dark:border-[#2e3c59] shadow-sm overflow-hidden p-12 text-center space-y-3">
        <BookOpen size={40} className="mx-auto text-slate-400 dark:text-slate-500" />
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          {searchQuery || selectedCategory || selectedBranch ? 'No books match your active filters' : 'No books in your catalog yet'}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
          {searchQuery || selectedCategory || selectedBranch
            ? 'Try adjusting your search term or clearing active category and branch filters.'
            : 'Get started by adding your first book catalog item or importing via CSV.'}
        </p>

        <div className="pt-2 flex items-center justify-center gap-2">
          {(searchQuery || selectedCategory || selectedBranch) ? (
            <button
              onClick={onClearFilters}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200"
            >
              Clear Filters
            </button>
          ) : (
            canCreate && (
              <button
                onClick={onOpenAddModal}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500"
              >
                Add First Book
              </button>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 dark:border-[#1e293b] flex items-center justify-between">
        <h2 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
          Library Book Catalog ({books.length})
        </h2>
        <span className="text-xs text-slate-500">Showing tenant isolated inventory</span>
      </div>

      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left text-xs align-middle min-w-[950px]">
          <thead className="bg-slate-100/90 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-300 dark:border-[#2e3c59]">
            <tr>
              <th className="px-4 py-3.5 whitespace-nowrap">Book Details</th>
              <th className="px-4 py-3.5 whitespace-nowrap">ISBN</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Category</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Physical Copies</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Primary Barcode</th>
              <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
              <th className="px-4 py-3.5 whitespace-nowrap text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
            {books.map((b) => {
              const copies = b.copies || [];
              const total = b.totalCopies ?? copies.length;
              const avail = b.availableCopies ?? copies.filter(c => c.status === 'available').length;
              const issued = b.issuedCopies ?? copies.filter(c => c.status === 'issued').length;
              const firstBarcode = copies[0]?.barcode || 'No Barcode';
              const isMember = (activeRole || '').toLowerCase() === 'member';

              return (
                <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors align-middle">
                  <td className="px-4 py-3.5 max-w-xs cursor-pointer" onClick={() => onSelectBook(b)}>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-11 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/40 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
                        <BookOpen size={18} className="text-purple-600 dark:text-purple-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 transition-colors truncate max-w-[220px] sm:max-w-xs leading-snug">{b.title}</p>
                        <p className="text-[11px] text-slate-500 truncate max-w-[220px] sm:max-w-xs">{b.author} {b.publisher ? `• ${b.publisher}` : ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-400 whitespace-nowrap font-medium">
                    {b.isbn}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {b.category || 'General'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="space-y-0.5 text-[11px] leading-tight">
                      <span className="font-bold text-slate-900 dark:text-white">{total} {total === 1 ? 'Copy' : 'Copies'}</span>
                      <div className="flex items-center gap-2 text-[10px] whitespace-nowrap font-medium">
                        <span className="text-emerald-600 dark:text-emerald-400">{avail} Available</span>
                        <span className="text-amber-600 dark:text-amber-400">{issued} Issued</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[11px] whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40 whitespace-nowrap font-bold tracking-tight">
                      {firstBarcode}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {avail > 0 ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 whitespace-nowrap">
                        In Stock
                      </span>
                    ) : total > 0 ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40 whitespace-nowrap">
                        All Issued
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 whitespace-nowrap">
                        No Copies
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {isMember && (
                        <button
                          onClick={() => onSelectBook(b)}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-500/10 hover:bg-purple-600 text-purple-700 hover:text-white dark:text-purple-300 dark:hover:text-white border border-purple-500/25 hover:border-purple-600 transition-all duration-150 inline-flex items-center gap-1.5 shadow-2xs whitespace-nowrap cursor-pointer"
                          title="Hold & Reserve Book"
                        >
                          <Clock size={13} className="shrink-0" />
                          <span>Hold / Reserve</span>
                        </button>
                      )}

                      <button
                        onClick={() => onSelectBook(b)}
                        className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        title="View Full Book Details"
                      >
                        <Info size={15} />
                      </button>

                      {canUpdate && (
                        <button
                          onClick={() => onOpenAddCopy(b)}
                          className="p-1.5 rounded-xl text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
                          title="Add Physical Copy"
                        >
                          <Plus size={15} />
                        </button>
                      )}

                      {canScan && (
                        <button
                          onClick={() => onOpenPrint(b)}
                          className="p-1.5 rounded-xl text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors cursor-pointer"
                          title="Print Barcode Labels"
                        >
                          <Printer size={15} />
                        </button>
                      )}

                      {canUpdate && (
                        <button
                          onClick={() => onOpenEdit(b)}
                          className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Edit Metadata"
                        >
                          <Pencil size={15} />
                        </button>
                      )}

                      {canDelete && (
                        <button
                          onClick={() => onArchive(b.id)}
                          className="p-1.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Archive Book"
                        >
                          <Archive size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
