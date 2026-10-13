import React from 'react';
import { Layers, Info, Pencil, Archive } from 'lucide-react';

/**
 * ShelfTable
 * Single Responsibility: Render table of shelves with branch location hierarchy, capacity progress, and row action buttons.
 */
export default function ShelfTable({
  filteredShelves = [],
  isLoading = false,
  searchQuery,
  selectedBranch,
  quickFilter,
  canCreate,
  canUpdate,
  canDelete,
  onOpenAddModal,
  onViewShelf,
  onEditShelf,
  onDeactivateShelf
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 dark:border-[#1e293b] flex items-center justify-between">
        <h2 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
          Library Shelves ({filteredShelves.length})
        </h2>
        <span className="text-xs text-slate-500">Real-time database occupancy metrics</span>
      </div>

      {isLoading ? (
        <div className="p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-none">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg skeleton-shimmer shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-4 w-36 rounded-md skeleton-shimmer" />
                  <div className="h-2.5 w-24 rounded-md skeleton-shimmer" />
                </div>
              </div>
              <div className="h-4 w-40 rounded-md skeleton-shimmer hidden sm:block" />
              <div className="h-4 w-24 rounded-md skeleton-shimmer hidden md:block" />
              <div className="h-5 w-16 rounded-full skeleton-shimmer" />
              <div className="h-7 w-16 rounded-lg skeleton-shimmer" />
            </div>
          ))}
        </div>
      ) : filteredShelves.length === 0 ? (
        <div className="p-12 text-center space-y-3">
          <Layers size={40} className="mx-auto text-slate-400 dark:text-slate-500" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {searchQuery || selectedBranch || quickFilter !== 'all'
              ? 'No shelves match your active filters'
              : 'No library shelves created yet'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Create your library shelves to enable cascading location selection and capacity management when adding books.
          </p>
          {canCreate && (
            <button
              onClick={onOpenAddModal}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 mt-2"
            >
              + Add First Shelf
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-100/90 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-300 dark:border-[#2e3c59]">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">Shelf & Code</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Branch Location Path</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Capacity & Occupancy</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Space Available</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
              {filteredShelves.map((s) => {
                const isFull = s.status === 'full' || s.availableSpace === 0;

                return (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors align-middle"
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/40 rounded-xl flex items-center justify-center shrink-0">
                          <Layers size={18} className="text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{s.name}</p>
                          <span className="font-mono text-[10px] text-purple-600 dark:text-purple-400 font-bold">
                            {s.code}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="space-y-0.5 text-[11px]">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">{s.branchName}</p>
                        <p className="text-[10px] text-slate-500">
                          {s.floor} → {s.section} → Rack {s.rackNumber}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 min-w-[160px] whitespace-nowrap">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px] font-semibold">
                          <span>
                            {s.occupiedCopies} / {s.capacity} Copies
                          </span>
                          <span className={isFull ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                            {s.occupancyPercent}%
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all rounded-full ${
                              isFull ? 'bg-rose-500' : s.occupancyPercent >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            style={{ width: `${s.occupancyPercent}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-[11px] whitespace-nowrap">
                      {s.availableSpace > 0 ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {s.availableSpace} Open Spaces
                        </span>
                      ) : (
                        <span className="text-rose-600 dark:text-rose-400 font-bold">0 (Full)</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {s.status === 'active' && s.availableSpace > 0 && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40 whitespace-nowrap">
                          Active
                        </span>
                      )}
                      {isFull && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40 whitespace-nowrap">
                          Full
                        </span>
                      )}
                      {s.status === 'inactive' && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 whitespace-nowrap">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onViewShelf(s.id)}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="View Shelf Contents"
                        >
                          <Info size={15} />
                        </button>

                        {canUpdate && (
                          <button
                            onClick={() => onEditShelf(s)}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Edit Shelf"
                          >
                            <Pencil size={15} />
                          </button>
                        )}

                        {canDelete && (
                          <button
                            onClick={() => onDeactivateShelf(s.id)}
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="Deactivate Shelf"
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
      )}
    </div>
  );
}
