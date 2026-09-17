import React from 'react';
import { Plus, Search, Building2, Loader2, Mail, Phone, MapPin } from 'lucide-react';
import Pagination from '../ui/Pagination';

/**
 * ErpPublishersTab
 * Single Responsibility: Publishers & Suppliers Directory view with server-side pagination, search, contact details and terms.
 */
export default function ErpPublishersTab({
  publishers = [],
  pagination = { page: 1, limit: 10, total: 0, totalPages: 1 },
  onPageChange,
  onLimitChange,
  search = '',
  onSearchChange,
  isLoading = false,
  onOpenPubModal
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm overflow-hidden flex flex-col">
      {/* Header & Actions */}
      <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white uppercase tracking-wider">
              Publishers & Suppliers Directory
            </h3>
            <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
              {pagination.total || publishers.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Maintain publisher contact directories, payment terms, and vendor codes.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPubModal}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-2 shadow-sm shadow-purple-500/20 transition-all self-start sm:self-auto cursor-pointer"
        >
          <Plus size={15} /> Add Publisher
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 bg-slate-50/60 dark:bg-[#0b1329]/60 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, code, contact, or email..."
            className="w-full pl-9 pr-3 py-1.5 bg-white dark:bg-[#111c44] border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
          />
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto relative">
        {isLoading && (
          <div className="absolute inset-0 bg-white/60 dark:bg-[#111a30]/60 backdrop-blur-[1px] flex items-center justify-center z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 shadow-md border border-slate-100 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Loader2 size={15} className="animate-spin text-purple-600" />
              Loading publishers...
            </div>
          </div>
        )}

        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="px-5 py-3.5">Publisher Name</th>
              <th className="px-5 py-3.5">Code</th>
              <th className="px-5 py-3.5">Contact Person</th>
              <th className="px-5 py-3.5">Email / Phone</th>
              <th className="px-5 py-3.5">Address / City</th>
              <th className="px-5 py-3.5">Payment Terms</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {publishers.length > 0 ? (
              publishers.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-[#152243]/50 transition-colors">
                  <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">
                    {p.name}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-purple-600 dark:text-purple-400 font-bold">
                    {p.code || 'PUB-1001'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600 dark:text-slate-300">
                    {p.contactPerson || 'N/A'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400">
                    {p.email || p.phone || 'contact@publisher.com'}
                  </td>
                  <td className="px-5 py-3.5 text-slate-500 dark:text-slate-400 max-w-xs truncate" title={p.address || p.city}>
                    {p.city ? `${p.city}${p.country ? `, ${p.country}` : ''}` : (p.address || '—')}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-700 dark:text-slate-300">
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {p.paymentTerms || 'Net 30'}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                  <Building2 size={36} className="mx-auto mb-2 opacity-30 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">No publishers found</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {search ? 'Try adjusting your search criteria.' : 'Click "Add Publisher" to register a new vendor/publisher.'}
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
        itemName="publishers"
      />
    </div>
  );
}
