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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Submit Support Ticket</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="create-ticket-form" autoComplete="off" onSubmit={onSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4 text-xs">
          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Issue Category *</label>
            <select
              value={ticketForm.category}
              onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white font-medium"
            >
              <option value="general">General Inquiry / Assistance</option>
              <option value="loan_issue">Borrowing & Circulation Issue</option>
              <option value="lost_book">Report Lost Book Copy</option>
              <option value="damaged_book">Report Damaged Book Condition</option>
              <option value="fine_dispute">Fine Calculation Dispute</option>
              <option value="digital_drm">DRM Digital Reader License Issue</option>
              <option value="membership_card">Membership Pass Assistance</option>
              <option value="book_recommendation">Recommend a Book / Resource</option>
            </select>
          </div>

          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Subject *</label>
            <input
              type="text"
              required
              placeholder="e.g. Returned Clean Architecture on Friday but fine still showing"
              value={ticketForm.subject}
              onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Detailed Description *</label>
            <textarea
              rows={3}
              required
              placeholder="Describe your issue with dates, book titles or copy barcodes..."
              value={ticketForm.description}
              onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
        </form>

        {/* Fixed Footer */}
        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-ticket-form"
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition shadow-md"
          >
            Submit Ticket
          </button>
        </div>
      </div>
    </div>
  );
}
