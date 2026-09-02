import React from 'react';
import { Plus } from 'lucide-react';

/**
 * ErpPublishersTab
 * Single Responsibility: Publishers & Suppliers Directory view with contact details and terms.
 */
export default function ErpPublishersTab({ publishers = [], onOpenPubModal }) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Publishers & Suppliers Directory
        </h3>
        <button
          onClick={onOpenPubModal}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"
        >
          <Plus size={14} /> Add Publisher
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Publisher Name</th>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Contact Person</th>
              <th className="px-4 py-3">Email / Phone</th>
              <th className="px-4 py-3">Payment Terms</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {publishers.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{p.name}</td>
                <td className="px-4 py-3 font-mono text-purple-600 font-bold">{p.code || 'PUB-1001'}</td>
                <td className="px-4 py-3 text-slate-500">{p.contactPerson || 'N/A'}</td>
                <td className="px-4 py-3 text-slate-500">{p.email || p.phone || 'contact@publisher.com'}</td>
                <td className="px-4 py-3 font-semibold">{p.paymentTerms || 'Net 30'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
