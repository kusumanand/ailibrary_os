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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen size={18} className="text-purple-600" /> {book.title}
            </h2>
            <p className="text-xs text-slate-500">ISBN: {book.isbn} • {book.author}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="flex border-b border-slate-200 dark:border-white/10 text-xs">
          <button
            onClick={() => setDetailTab('info')}
            className={`px-4 py-2 font-bold border-b-2 ${detailTab === 'info' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500'}`}
          >
            Metadata
          </button>
          <button
            onClick={() => setDetailTab('copies')}
            className={`px-4 py-2 font-bold border-b-2 ${detailTab === 'copies' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500'}`}
          >
            Physical Copies ({book.copies?.length || 0})
          </button>
          <button
            onClick={() => setDetailTab('barcode')}
            className={`px-4 py-2 font-bold border-b-2 ${detailTab === 'barcode' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500'}`}
          >
            Barcode Stickers
          </button>
        </div>

        {detailTab === 'info' && (
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-400 block font-bold">Publisher</span>
              <span className="text-slate-900 dark:text-white">{book.publisher || 'N/A'}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-bold">Publication Year</span>
              <span className="text-slate-900 dark:text-white">{book.publishYear || 'N/A'}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-bold">Edition</span>
              <span className="text-slate-900 dark:text-white">{book.edition || '1st Edition'}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-bold">Language</span>
              <span className="text-slate-900 dark:text-white">{book.language || 'English'}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-bold">Category</span>
              <span className="text-slate-900 dark:text-white">{book.category || 'General'}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-bold">Pages</span>
              <span className="text-slate-900 dark:text-white">{book.pages || 'N/A'}</span>
            </div>
            <div className="col-span-2">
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
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-600 text-white hover:bg-purple-500"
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
                      <td className="p-2.5 text-slate-500">{c.rack || 'Unassigned'}</td>
                      <td className="p-2.5 capitalize">{c.condition || 'new'}</td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${c.status === 'available' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          onClick={() => onOpenReplaceBarcode(c)}
                          className="text-xs text-purple-600 hover:underline font-semibold"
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
    </div>
  );
}
