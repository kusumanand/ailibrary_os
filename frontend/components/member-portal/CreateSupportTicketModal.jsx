'use client';
import React from 'react';
import { X } from 'lucide-react';

/**
 * CreateSupportTicketModal Component
 * Single Responsibility: Modal form for submitting member support inquiries and dispute tickets.
 */
export default function CreateSupportTicketModal({
  isOpen,
  onClose,
  ticketForm,
  setTicketForm,
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <form onSubmit={onSubmit} className="w-full max-w-md bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-2xl space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Submit Support Ticket</h3>
          <button type="button" onClick={onClose} className="text-slate-400">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-bold mb-1">Issue Category *</label>
            <select
              value={ticketForm.category}
              onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            >
              <option value="general">General Inquiry / Assistance</option>
              <option value="lost_book">Report Lost Book Copy</option>
              <option value="damaged_book">Report Damaged Book Condition</option>
              <option value="fine_dispute">Fine Calculation Dispute</option>
              <option value="digital_drm">DRM Digital Reader License Issue</option>
              <option value="membership_card">Membership Pass Replacement</option>
            </select>
          </div>

          <div>
            <label className="block font-bold mb-1">Subject *</label>
            <input
              type="text"
              required
              placeholder="e.g. Returned Clean Architecture on Friday but fine still showing"
              value={ticketForm.subject}
              onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>

          <div>
            <label className="block font-bold mb-1">Detailed Description *</label>
            <textarea
              rows={3}
              required
              placeholder="Describe your issue with dates, book titles or copy barcodes..."
              value={ticketForm.description}
              onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500"
          >
            Submit Ticket
          </button>
        </div>
      </form>
    </div>
  );
}
