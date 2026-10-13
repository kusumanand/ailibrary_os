'use client';
import React from 'react';
import { HelpCircle } from 'lucide-react';

export default function MemberSupportTab({
  tickets = [],
  resetTicketForm,
  setShowTicketModal,
  handleViewTicket
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">Member Helpdesk & Ticket Center</h3>
          <p className="text-xs text-slate-500 mt-0.5">Submit inquiries, report lost/damaged books, dispute fines, or recommend new catalog titles</p>
        </div>
        <button
          onClick={() => {
            resetTicketForm();
            setShowTicketModal(true);
          }}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1.5"
        >
          <HelpCircle size={14} /> New Support Ticket
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs align-middle">
          <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Ticket #</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Created Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {tickets.length === 0 ? (
              <tr><td colSpan={6} className="py-10 text-center text-slate-400">No support tickets submitted yet.</td></tr>
            ) : (
              tickets.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">{t.ticketNumber}</td>
                  <td className="px-4 py-3 capitalize font-semibold">{t.category.replace('_', ' ')}</td>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{t.subject}</td>
                  <td className="px-4 py-3 text-slate-500">{new Date(t.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      t.status === 'resolved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                    }`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleViewTicket(t)}
                      className="px-3 py-1 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                    >
                      View Thread
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
