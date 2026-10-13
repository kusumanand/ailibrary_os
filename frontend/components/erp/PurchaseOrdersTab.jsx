'use client';
import React from 'react';
import { Search, Plus, FileText, Eye, CheckCircle2, Truck, XCircle, ShoppingBag, Clock } from 'lucide-react';

export default function PurchaseOrdersTab({
  purchaseOrders = [],
  isLoading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  pagination,
  onPageChange,
  onCreatePo,
  onViewPo,
  onReceivePo,
  onStatusChange,
  canManage,
  currencySymbol = '₹'
}) {
  const getStatusBadge = (status) => {
    switch (status) {
      case 'received':
      case 'fulfilled':
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={11} /> Received
          </span>
        );
      case 'ordered':
      case 'issued':
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Truck size={11} /> Ordered
          </span>
        );
      case 'partially_received':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
            <Clock size={11} /> Partially Received
          </span>
        );
      case 'pending_approval':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Clock size={11} /> Pending Approval
          </span>
        );
      case 'cancelled':
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <XCircle size={11} /> Cancelled
          </span>
        );
      case 'draft':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-slate-500/10 text-slate-600 dark:text-slate-400">
            Draft
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-[#111a30] p-4 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div className="flex items-center gap-2.5 flex-1 max-w-lg">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              placeholder="Search by PO number, vendor, or book titles..."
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
            <option value="all">All Statuses</option>
            <option value="ordered">Ordered</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="received">Received</option>
            <option value="draft">Draft</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {canManage && (
          <button
            onClick={onCreatePo}
            className="h-9 px-4 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-sm transition shrink-0 self-end sm:self-auto cursor-pointer"
          >
            <Plus size={15} /> Create Purchase Order
          </button>
        )}
      </div>

      {/* Purchase Orders Table */}
      <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#0b1329]/50 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">PO Number</th>
                <th className="py-3 px-4">Vendor</th>
                <th className="py-3 px-4">Order Items</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-medium">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={7} className="py-4 px-4">
                      <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded-lg w-full" />
                    </td>
                  </tr>
                ))
              ) : purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <ShoppingBag className="mx-auto mb-2 opacity-30 text-purple-500" size={36} />
                    <p className="font-bold text-sm text-slate-600 dark:text-slate-300">No Purchase Orders Found</p>
                    <p className="text-xs text-slate-400 mt-0.5">Generate orders to purchase books from publishers</p>
                  </td>
                </tr>
              ) : (
                purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-1.5">
                        <FileText size={14} className="text-purple-600 dark:text-purple-400 shrink-0" />
                        <span>{po.poNumber}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-800 dark:text-slate-200">{po.vendor}</p>
                      {po.branchName && (
                        <p className="text-[10px] text-slate-400">{po.branchName}</p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 max-w-xs truncate text-slate-600 dark:text-slate-300">
                      {po.items || (Array.isArray(po.itemsJson) && po.itemsJson.length > 0 ? po.itemsJson.map(i => `${i.quantity}x ${i.title}`).join(', ') : 'Book Procurement')}
                    </td>

                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                      {po.date || (po.createdAt ? new Date(po.createdAt).toLocaleDateString() : '—')}
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                      {currencySymbol}{(po.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    <td className="py-3.5 px-4">
                      {getStatusBadge(po.status)}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onViewPo(po)}
                          title="View Order Details & Print"
                          className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-purple-500/10 hover:text-purple-600 text-slate-600 dark:text-slate-300 transition flex items-center gap-1"
                        >
                          <Eye size={12} /> View
                        </button>

                        {canManage && (po.status === 'draft' || po.status === 'pending_approval') && (
                          <button
                            onClick={() => onStatusChange(po.id, 'ordered')}
                            title="Mark as Ordered"
                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 transition flex items-center gap-1"
                          >
                            <Truck size={12} /> Order
                          </button>
                        )}

                        {canManage && (po.status === 'ordered' || po.status === 'partially_received') && (
                          <button
                            onClick={() => onReceivePo(po)}
                            title="Receive Shipment & Create Book Copies"
                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 transition flex items-center gap-1"
                          >
                            <CheckCircle2 size={12} /> Receive
                          </button>
                        )}

                        {canManage && po.status !== 'cancelled' && po.status !== 'received' && po.status !== 'fulfilled' && (
                          <button
                            onClick={() => {
                              if (confirm(`Are you sure you want to cancel purchase order ${po.poNumber}?`)) {
                                onStatusChange(po.id, 'cancelled');
                              }
                            }}
                            title="Cancel Order"
                            className="w-7 h-7 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-600 flex items-center justify-center transition"
                          >
                            <XCircle size={13} />
                          </button>
                        )}
                      </div>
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
              Showing page <strong className="text-slate-700 dark:text-slate-200">{pagination.page}</strong> of <strong className="text-slate-700 dark:text-slate-200">{pagination.totalPages}</strong> ({pagination.total} total orders)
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
