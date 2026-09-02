import React from 'react';
import { Layers, Plus } from 'lucide-react';

/**
 * ShelfMetricsCards
 * Single Responsibility: Top header banner and 5 summary KPI cards for shelf statistics.
 */
export default function ShelfMetricsCards({
  canCreate,
  onOpenAddModal,
  totalShelvesCount,
  activeShelvesCount,
  fullShelvesCount,
  totalCapacitySum,
  totalOccupiedSum,
  totalAvailableSpaceSum
}) {
  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#111a30] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Layers className="text-purple-600 dark:text-purple-400" size={24} />
            Library Shelf & Location Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Organize shelves, sections, racks, physical copy capacity limits & occupancy tracking
          </p>
        </div>

        {canCreate && (
          <button
            onClick={onOpenAddModal}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all flex items-center gap-2"
          >
            <Plus size={15} /> Add New Shelf
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Shelves
          </p>
          <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">{totalShelvesCount}</p>
          <span className="text-[10px] text-purple-600 font-medium">Library Shelves</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Active Shelves
          </p>
          <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            {activeShelvesCount}
          </p>
          <span className="text-[10px] text-emerald-600 font-medium">Ready for Books</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Full Shelves
          </p>
          <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">{fullShelvesCount}</p>
          <span className="text-[10px] text-rose-600 font-medium">100% Occupied</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Total Capacity
          </p>
          <p className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">{totalCapacitySum}</p>
          <span className="text-[10px] text-slate-500 font-medium">{totalOccupiedSum} Occupied</span>
        </div>

        <div className="bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Available Space
          </p>
          <p className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-1">
            {totalAvailableSpaceSum}
          </p>
          <span className="text-[10px] text-purple-600 font-medium">Open Spaces</span>
        </div>
      </div>
    </>
  );
}
