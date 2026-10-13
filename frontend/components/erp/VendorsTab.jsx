'use client';
import React from 'react';
import { Search, Plus, Building2, Edit2, Trash2, Power, Mail, Phone, MapPin, CheckCircle2, XCircle } from 'lucide-react';

export default function VendorsTab({
  vendors = [],
  isLoading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  pagination,
  onPageChange,
  onAddVendor,
  onEditVendor,
  onDeleteVendor,
  onToggleStatus,
  canManage
}) {
  return (
    <div className="space-y-4">
      {/* Search & Filter Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div className="flex items-center gap-2.5 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Search vendors by name, contact, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none focus:border-purple-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 font-bold text-slate-700 dark:text-slate-300 outline-none cursor-pointer shrink-0"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        {canManage && (
          <button
            onClick={onAddVendor}
            className="h-9 px-4 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-sm transition shrink-0 self-end sm:self-auto cursor-pointer"
          >
            <Plus size={15} /> Add Vendor
          </button>
        )}
      </div>

      {/* Vendors Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0b1329]/50 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Vendor / Publisher</th>
                <th className="py-3 px-4">Contact Person</th>
                <th className="py-3 px-4">Phone & Email</th>
                <th className="py-3 px-4">Address / Tax ID</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="py-4 px-4">
                      <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded-lg w-full" />
                    </td>
                  </tr>
                ))
              ) : vendors.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <Building2 className="mx-auto mb-2 opacity-30 text-purple-500" size={36} />
                    <p className="font-bold text-sm text-slate-600 dark:text-slate-300">No Vendors Found</p>
                    <p className="text-xs text-slate-400 mt-0.5">Add publishers and suppliers to begin procurement</p>
                  </td>
                </tr>
              ) : (
                vendors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Building2 size={15} className="text-purple-600 dark:text-purple-400 shrink-0" />
                        <span>{v.name}</span>
                      </div>
                      {v.notes && (
                        <p className="text-[11px] text-slate-400 mt-0.5 max-w-xs truncate">{v.notes}</p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      {v.contactPerson || <span className="text-slate-400">—</span>}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        {v.phone && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                            <Phone size={11} className="text-slate-400" /> {v.phone}
                          </div>
                        )}
                        {v.email && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                            <Mail size={11} className="text-slate-400" /> {v.email}
                          </div>
                        )}
                        {!v.phone && !v.email && <span className="text-slate-400">—</span>}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        {v.address && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 max-w-xs truncate">
                            <MapPin size={11} className="text-slate-400 shrink-0" /> {v.address}
                          </div>
                        )}
                        {v.taxId && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            GST: {v.taxId}
                          </span>
                        )}
                        {!v.address && !v.taxId && <span className="text-slate-400">—</span>}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold ${v.isActive !== false ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-slate-500/10 text-slate-500'}`}>
                        {v.isActive !== false ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
                        {v.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {canManage && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onEditVendor(v)}
                            title="Edit Vendor"
                            className="w-7 h-7 rounded-lg hover:bg-purple-500/10 text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 flex items-center justify-center transition"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => onToggleStatus(v)}
                            title={v.isActive !== false ? 'Deactivate' : 'Activate'}
                            className="w-7 h-7 rounded-lg hover:bg-amber-500/10 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 flex items-center justify-center transition"
                          >
                            <Power size={13} />
                          </button>
                          <button
                            onClick={() => onDeleteVendor(v)}
                            title="Delete Vendor"
                            className="w-7 h-7 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-600 flex items-center justify-center transition"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="text-slate-400">
              Showing page <strong className="text-slate-700 dark:text-slate-200">{pagination.page}</strong> of <strong className="text-slate-700 dark:text-slate-200">{pagination.totalPages}</strong> ({pagination.total} total vendors)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Previous
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange(pagination.page + 1)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
