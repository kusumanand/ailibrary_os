import React, { useState } from 'react';
import { BookOpen, X, Barcode } from 'lucide-react';

/**
 * BookCopyDrawer
 * Single Responsibility: Renders book metadata, accessioned physical copies list, and barcode preview drawer.
 */
export default function BookCopyDrawer({
  book,
  onClose,
  canUpdate,
  activeTenant,
  onOpenAddCopy,
  onOpenReplaceBarcode
}) {
  const [detailTab, setDetailTab] = useState('info');

  if (!book) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-3xl bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Fixed Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen size={18} className="text-purple-600" /> {book.title}
            </h2>
            <p className="text-xs text-slate-500">ISBN: {book.isbn} • {book.author}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sub-tabs Bar (Shrink-0) */}
        <div className="flex border-b border-slate-200 dark:border-white/10 text-xs px-5 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            onClick={() => setDetailTab('info')}
            className={`px-4 py-2.5 font-bold border-b-2 transition ${detailTab === 'info' ? 'border-purple-600 text-purple-600 dark:text-purple-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Metadata
          </button>
          <button
            onClick={() => setDetailTab('copies')}
            className={`px-4 py-2.5 font-bold border-b-2 transition ${detailTab === 'copies' ? 'border-purple-600 text-purple-600 dark:text-purple-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Physical Copies ({book.copies?.length || 0})
          </button>
          <button
            onClick={() => setDetailTab('barcode')}
            className={`px-4 py-2.5 font-bold border-b-2 transition ${detailTab === 'barcode' ? 'border-purple-600 text-purple-600 dark:text-purple-400' : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'}`}
          >
            Barcode Stickers
          </button>
        </div>

        {/* Scrollable Tab Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          {detailTab === 'info' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block font-bold">Publisher</span>
                <span className="text-slate-900 dark:text-white font-medium">{book.publisher || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-bold">Publication Year</span>
                <span className="text-slate-900 dark:text-white font-medium">{book.publishYear || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-bold">Edition</span>
                <span className="text-slate-900 dark:text-white font-medium">{book.edition || '1st Edition'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-bold">Language</span>
                <span className="text-slate-900 dark:text-white font-medium">{book.language || 'English'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-bold">Category</span>
                <span className="text-slate-900 dark:text-white font-medium">{book.category || 'General'}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-bold">Pages</span>
                <span className="text-slate-900 dark:text-white font-medium">{book.pages || 'N/A'}</span>
              </div>
              <div className="col-span-1 sm:col-span-2">
                <span className="text-slate-400 block font-bold">Description</span>
                <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">{book.description || 'No description recorded.'}</p>
              </div>
            </div>
          )}

          {detailTab === 'copies' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Copy Accession List</span>
                {canUpdate && (
                  <button
                    onClick={() => onOpenAddCopy(book.id)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 text-white hover:bg-purple-500 transition"
                  >
                    + Add New Copy
                  </button>
                )}
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-white/10 rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                    <tr>
                      <th className="p-2.5">Barcode</th>
                      <th className="p-2.5">Copy #</th>
                      <th className="p-2.5">Branch</th>
                      <th className="p-2.5">Rack Location</th>
                      <th className="p-2.5">Condition</th>
                      <th className="p-2.5">Status</th>
                      <th className="p-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {(book.copies || []).map(c => (
                      <tr key={c.id}>
                        <td className="p-2.5 font-mono text-purple-600 dark:text-purple-400 font-bold">{c.barcode}</td>
                        <td className="p-2.5">Copy #{c.copyNumber || 1}</td>
                        <td className="p-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40">
                            🏢 {c.branchName || (c.branchId ? 'Assigned Branch' : 'Main Branch')}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-500">{c.rack || 'Unassigned'}</td>
                        <td className="p-2.5 capitalize">{c.condition || 'new'}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.status === 'available' ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'}`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="p-2.5 text-right">
                          <button
                            onClick={() => onOpenReplaceBarcode(c)}
                            className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-semibold"
                          >
                            Replace Barcode
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {detailTab === 'barcode' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">Visual representation of barcode stickers for physical inventory tag scanning:</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(book.copies || []).map(c => (
                  <div key={c.id} className="p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white text-slate-900 space-y-2">
                    <div className="flex items-center justify-between border-b pb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider">{activeTenant?.name || 'Library System'}</span>
                      <span className="text-[10px] font-bold text-slate-500">Copy #{c.copyNumber || 1}</span>
                    </div>
                    <p className="text-xs font-extrabold truncate">{book.title}</p>
                    
                    <div className="py-2 flex flex-col items-center">
                      <div className="h-10 w-full flex items-center justify-center gap-1 bg-slate-900 p-2 rounded">
                        <Barcode size={32} className="text-white" />
                      </div>
                      <span className="font-mono text-xs font-bold mt-1 text-slate-900">{c.barcode}</span>
                    </div>

                    <div className="text-[9px] text-slate-500 flex justify-between">
                      <span>ISBN: {book.isbn}</span>
                      <span>{c.rack || 'Floor 1'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
