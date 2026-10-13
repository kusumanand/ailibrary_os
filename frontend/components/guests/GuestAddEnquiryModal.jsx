'use client';
import React, { useState } from 'react';
import { MessageSquare, X, PlusCircle, Sparkles, Building2 } from 'lucide-react';

/**
 * GuestAddEnquiryModal
 * Modal for creating and logging a new guest enquiry or multi-channel request.
 */
export default function GuestAddEnquiryModal({
  isOpen,
  branches = [],
  activeBranchId,
  submitting,
  onClose,
  onSubmit
}) {
  const [form, setForm] = useState({
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    category: 'general',
    priority: 'normal',
    branchId: activeBranchId || '',
    subject: '',
    message: ''
  });
  const [validationError, setValidationError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.subject.trim()) {
      setValidationError('Please provide an enquiry subject.');
      return;
    }
    if (!form.message.trim()) {
      setValidationError('Please provide enquiry details/message.');
      return;
    }
    if (form.guestPhone && form.guestPhone.trim()) {
      const cleanPhone = form.guestPhone.trim().replace(/\D/g, '');
      if (cleanPhone.length !== 10) {
        setValidationError('Phone Number must be exactly 10 digits.');
        return;
      }
    }
    setValidationError('');
    onSubmit({
      ...form,
      guestPhone: form.guestPhone ? form.guestPhone.trim().replace(/\D/g, '').slice(0, 10) : null,
      branchId: form.branchId || activeBranchId || null
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#0f172a] border border-cyan-500/30 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare size={18} className="text-cyan-500" /> Log Guest Enquiry & Question
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4 text-xs">
            {validationError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-bold text-xs">
                {validationError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Guest Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Sarah Jenkins"
                  value={form.guestName}
                  onChange={(e) => setForm({ ...form, guestName: e.target.value })}
                  className="input-field text-xs w-full"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Contact Email
                </label>
                <input
                  type="email"
                  placeholder="guest@example.com"
                  value={form.guestEmail}
                  onChange={(e) => setForm({ ...form, guestEmail: e.target.value })}
                  className="input-field text-xs w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Phone (10 digits)
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  placeholder="9876543210"
                  value={form.guestPhone}
                  onChange={(e) => setForm({ ...form, guestPhone: e.target.value })}
                  className="input-field text-xs w-full"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="input-field text-xs w-full font-semibold"
                >
                  <option value="general">General Inquiry</option>
                  <option value="membership">Membership & Plans</option>
                  <option value="book_request">Book/Resource Request</option>
                  <option value="facilities">Facility / Reading Room</option>
                  <option value="research_access">Research Consultation</option>
                  <option value="event_inquiry">Event & Workshop</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Priority
                </label>
                <select
                  value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}
                  className="input-field text-xs w-full font-semibold"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              {branches.length > 0 && (
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 flex items-center gap-1">
                    <Building2 size={12} /> Assigned Branch
                  </label>
                  <select
                    value={form.branchId}
                    onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                    className="input-field text-xs w-full font-semibold"
                  >
                    <option value="">All / Main Branch</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Subject <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Access to special archival collections"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="input-field text-xs w-full font-semibold"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Enquiry Details / Message <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                placeholder="Describe the visitor's questions, requests, or required assistance in detail..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="input-field text-xs w-full resize-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070d19]/60 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary text-xs rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary text-xs rounded-xl flex items-center gap-1.5 shadow-md"
            >
              {submitting ? 'Submitting...' : 'Submit Enquiry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
