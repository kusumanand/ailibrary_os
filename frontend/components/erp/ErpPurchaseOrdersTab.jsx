import React from 'react';
import { Plus, Search, Filter, Loader2, FileText, CheckCircle2, Clock, Truck, XCircle, AlertCircle } from 'lucide-react';
import Pagination from '../ui/Pagination';

/**
 * ErpPurchaseOrdersTab
 * Single Responsibility: Purchase Orders Registry with server-side pagination, search, status filtering, and creation action.
 */
export default function ErpPurchaseOrdersTab({
  purchaseOrders = [],
  pagination = { page: 1, limit: 10, total: 0, totalPages: 1 },
  onPageChange,
  onLimitChange,
  search = '',
  onSearchChange,
  statusFilter = '',
  onStatusFilterChange,
  isLoading = false,
  formatCurrency,
  onOpenPoModal
}) {
  const getStatusBadge = (status) => {
    const s = (status || 'approved').toLowerCase();
    switch (s) {
      case 'received':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 size={11} /> Received
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
            <CheckCircle2 size={11} /> Approved
          </span>
        );
      case 'pending_approval':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
            <Clock size={11} /> Pending Approval
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
            <XCircle size={11} /> Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm overflow-hidden flex flex-col">
      {/* Header & Actions */}
      <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white uppercase tracking-wider">
              Purchase Orders Registry
            </h3>
            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
              {pagination.total || purchaseOrders.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track and manage procurement orders, linked fiscal budgets, and delivery status.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPoModal}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2 shadow-sm shadow-purple-500/20 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus size={15} /> Create Purchase Order
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 bg-slate-50/60 dark:bg-[#0b1329]/60 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search PO#, vendor, or item..."
            className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-[#111c44] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter size={14} className="text-slate-400" />
          <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="bg-white dark:bg-[#111c44] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer w-full sm:w-auto"
          >
            <option value="">All Statuses</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="approved">Approved</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto relative">
        {isLoading && (
          <div className="absolute inset-0 bg-white/60 dark:bg-[#111a30]/60 backdrop-blur-[1px] flex items-center justify-center z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 shadow-md border border-slate-100 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Loader2 size={15} className="animate-spin text-purple-600" />
              Loading purchase orders...
            </div>
          </div>
        )}

        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-5 py-3.5">PO Number</th>
              <th className="px-5 py-3.5">Vendor / Publisher</th>
              <th className="px-5 py-3.5">Items Description</th>
              <th className="px-5 py-3.5">Linked Budget</th>
              <th className="px-5 py-3.5">Amount</th>
              <th className="px-5 py-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {purchaseOrders.length > 0 ? (
              purchaseOrders.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50/80 dark:hover:bg-[#152243]/50 transition-colors">
                  <td className="px-5 py-3.5 font-mono font-bold text-purple-600 dark:text-purple-400">
                    {po.poNumber}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                    {po.vendor}
                  </td>
                  <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 max-w-xs truncate" title={po.items}>
                    {po.items}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-600 dark:text-slate-300">
                    {po.budgetName || 'General Acquisition'}
                  </td>
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-900 dark:text-slate-100">
                    {formatCurrency(po.amount)}
                  </td>
                  <td className="px-5 py-3.5">
                    {getStatusBadge(po.status)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                  <FileText size={36} className="mx-auto mb-2 opacity-30 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No purchase orders found</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {search || statusFilter ? 'Try adjusting your search or filters.' : 'Click "Create Purchase Order" to draft a new order.'}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Server Pagination Footer */}
      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={onPageChange}
        onLimitChange={onLimitChange}
        isLoading={isLoading}
        itemName="purchase orders"
      />
    </div>
  );
}
