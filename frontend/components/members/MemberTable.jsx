import React from 'react';
import { Users, Info, QrCode, Pencil, ShieldAlert, CreditCard, ChevronLeft, ChevronRight, Mail } from 'lucide-react';

/**
 * MemberTable
 * Single Responsibility: Renders the member directory table, badges, pagination, and row actions.
 */
export default function MemberTable({
  members = [],
  pagination = { page: 1, totalPages: 1, total: 0 },
  isLoading = false,
  searchQuery = '',
  statusFilter = '',
  planFilter = '',
  onClearFilters,
  onPageChange,
  onOpenProfile,
  onOpenPassModal,
  onOpenEditModal,
  onOpenSuspendModal,
  onOpenCardModal,
  onOpenCommModal
}) {

  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 dark:border-[#1e293b] flex items-center justify-between">
        <h2 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
          Member Records ({pagination.total})
        </h2>
        {isLoading && <span className="text-xs text-purple-600 animate-pulse font-semibold">Refreshing directory...</span>}
      </div>

      {isLoading ? (
        <div className="p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-none">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl skeleton-shimmer shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-4 w-44 rounded-md skeleton-shimmer" />
                  <div className="h-3 w-32 rounded-md skeleton-shimmer" />
                </div>
              </div>
              <div className="h-4 w-28 rounded-md skeleton-shimmer hidden sm:block" />
              <div className="h-5 w-24 rounded-lg skeleton-shimmer hidden md:block" />
              <div className="h-5 w-20 rounded-full skeleton-shimmer" />
              <div className="h-7 w-20 rounded-lg skeleton-shimmer" />
            </div>
          ))}
        </div>
      ) : members.length === 0 ? (
        <div className="p-12 text-center space-y-3">
          <Users size={40} className="mx-auto text-slate-400 dark:text-slate-500" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            {searchQuery || statusFilter || planFilter ? 'No members match your search criteria' : 'No library members registered yet'}
          </p>
          <button
            onClick={onClearFilters}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left text-xs align-middle min-w-[950px]">
            <thead className="bg-slate-100/90 dark:bg-[#0b1329] text-slate-700 dark:text-slate-300 font-bold uppercase tracking-wider border-b border-slate-300 dark:border-[#2e3c59]">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">Member Details</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Card Barcode</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Plan & Branch</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Active Loans</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Outstanding Fine</th>
                <th className="px-4 py-3.5 whitespace-nowrap">Membership Status</th>
                <th className="px-4 py-3.5 whitespace-nowrap text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
              {members.map((m) => {
                const isBlocked = m.cardStatus === 'blocked' || m.cardStatus === 'suspended' || !m.isActive;
                const isExpiring = m.expiryDate && new Date(m.expiryDate) < new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
                const fine = parseFloat(m.pendingFine) || 0;
                const borrowed = parseInt(m.currentBorrowed, 10) || 0;
                const limit = parseInt(m.allowedBooks, 10) || 5;

                return (
                  <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors align-middle">
                    <td className="px-4 py-3.5 max-w-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-xl flex items-center justify-center font-bold shrink-0 shadow-xs">
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate max-w-[180px] leading-snug">{m.name}</p>
                          <p className="text-[11px] text-slate-500 truncate max-w-[180px]">{m.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] whitespace-nowrap">
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/40 font-bold tracking-tight">
                          {m.cardBarcode || m.cardNumber || `MEM-${m.id.substring(0, 6)}`}
                        </span>
                        <p className="text-[10px] text-slate-400 font-sans">{m.cardNumber}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="space-y-0.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {m.membershipPlan || 'Standard Reader'}
                        </span>
                        <p className="text-[10px] text-slate-500">{m.branchName || 'Main Branch'}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white">
                        {borrowed} / {limit} Books
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap font-semibold text-[11px]">
                      {fine > 0 ? (
                        <span className="text-rose-600 dark:text-rose-400 font-bold">₹{fine.toFixed(2)}</span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">Clear (₹0)</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {isBlocked ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
                          Suspended
                        </span>
                      ) : isExpiring ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
                          Expiring Soon
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onOpenProfile(m.id)}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="View Full Profile Drawer"
                        >
                          <Info size={15} />
                        </button>
                        <button
                          onClick={() => onOpenPassModal(m)}
                          className="p-1.5 rounded-lg text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40"
                          title="Digital Library Pass"
                        >
                          <QrCode size={15} />
                        </button>
                        <button
                          onClick={() => onOpenEditModal(m)}
                          className="p-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                          title="Edit Member Profile"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => onOpenSuspendModal(m)}
                          className="p-1.5 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                          title="Suspend/Activate Member"
                        >
                          <ShieldAlert size={15} />
                        </button>
                        <button
                          onClick={() => onOpenCommModal && onOpenCommModal(m)}
                          className="p-1.5 rounded-lg text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40"
                          title="Send Email / WhatsApp Message"
                        >
                          <Mail size={15} />
                        </button>
                        <button
                          onClick={() => onOpenCardModal(m)}
                          className="p-1.5 rounded-lg text-cyan-600 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-950/40"
                          title="Replace Library Card"
                        >
                          <CreditCard size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Server Pagination Controls */}
      <div className="p-4 border-t border-slate-100 dark:border-[#1e293b] flex items-center justify-between">
        <span className="text-xs text-slate-500">
          Page {pagination.page} of {pagination.totalPages} ({pagination.total} members)
        </span>
        <div className="flex items-center gap-2">
          <button
            disabled={pagination.page <= 1}
            onClick={() => onPageChange(pagination.page - 1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 text-slate-600 dark:text-slate-300"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onPageChange(pagination.page + 1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 text-slate-600 dark:text-slate-300"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
