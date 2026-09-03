import React from 'react';
import { Layers, X } from 'lucide-react';

/**
 * ShelfDrawer
 * Single Responsibility: Dialog showing detailed shelf capacity, location hierarchy, and table of assigned book copies.
 */
export default function ShelfDrawer({ selectedShelf, onClose, onStartMoveCopy }) {
  if (!selectedShelf) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white dark:bg-[#111a30] border border-slate-200 dark:border-[#1e293b] rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl my-8">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#1e293b] pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers size={18} className="text-purple-600" /> {selectedShelf.name} ({selectedShelf.code})
            </h2>
            <p className="text-xs text-slate-500">
              Location: {selectedShelf.branchName} → {selectedShelf.floor} → {selectedShelf.section} → Rack{' '}
              {selectedShelf.rackNumber}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        {/* Occupancy Indicator Banner */}
        <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/40 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-purple-900 dark:text-purple-200">
              Shelf Capacity Metrics
            </span>
            <p className="text-sm font-extrabold text-purple-700 dark:text-purple-300 mt-0.5">
              {selectedShelf.occupiedCopies} / {selectedShelf.capacity} Copies Occupied (
              {selectedShelf.occupancyPercent}%)
            </p>
          </div>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
            {selectedShelf.availableSpace} Open Spaces
          </span>
        </div>

        {/* Copies Table */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Books Assigned to this Shelf ({selectedShelf.copies?.length || 0})
          </span>

          {(selectedShelf.copies || []).length === 0 ? (
            <div className="p-8 text-center border border-dashed rounded-xl text-xs text-slate-400">
              No physical book copies assigned to this shelf yet.
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-white/10 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
                  <tr>
                    <th className="p-2.5">Book Title</th>
                    <th className="p-2.5">Barcode</th>
                    <th className="p-2.5">Condition</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {selectedShelf.copies.map((c) => (
                    <tr key={c.copyId}>
                      <td className="p-2.5">
                        <p className="font-bold text-slate-900 dark:text-white">{c.bookTitle}</p>
                        <p className="text-[10px] text-slate-500">
                          {c.bookAuthor} • {c.isbn}
                        </p>
                      </td>
                      <td className="p-2.5 font-mono text-purple-600 font-bold">{c.barcode}</td>
                      <td className="p-2.5 capitalize">{c.condition}</td>
                      <td className="p-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.status === 'available'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="p-2.5 text-right">
                        <button
                          onClick={() => onStartMoveCopy(c)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 hover:bg-indigo-100"
                        >
                          Move Shelf
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
