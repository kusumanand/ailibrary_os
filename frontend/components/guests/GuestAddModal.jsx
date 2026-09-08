import React from 'react';
import { UserPlus, X } from 'lucide-react';

/**
 * GuestAddModal
 * Single Responsibility: Modal form for registering a new walk-in guest visitor.
 */
export default function GuestAddModal({
  isOpen,
  form,
  setForm,
  submitting,
  onClose,
  onSubmit,
  branches,
  activeBranchId
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-lg max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <UserPlus size={18} className="text-purple-600" /> Register Walk-in Visitor
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="guest-add-form" onSubmit={onSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Full Name *</label>
            <input
              type="text"
              required
              placeholder="Visitor full name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="input-field text-xs w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Email Address</label>
              <input
                type="email"
                placeholder="visitor@domain.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input-field text-xs w-full"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Phone Number</label>
              <input
                type="tel"
                placeholder="+1 555 0192"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field text-xs w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Visitor Type</label>
              <select
                value={form.guestType}
                onChange={(e) => setForm({ ...form, guestType: e.target.value })}
                className="input-field text-xs w-full font-bold"
              >
                <option value="general">General Public</option>
                <option value="researcher">Academic Researcher</option>
                <option value="student">External Student</option>
                <option value="faculty_visitor">Visiting Faculty</option>
                <option value="alumni">University Alumni</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Institution / Org</label>
              <input
                type="text"
                placeholder="University or Company"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
                className="input-field text-xs w-full"
              />
            </div>
          </div>

          {branches && branches.length > 0 && (
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Assigned Branch</label>
              <select
                value={form.branchId || activeBranchId || ''}
                onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                className="input-field text-xs w-full font-bold"
              >
                <option value="">Select Branch (Defaults to Active Branch)</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Purpose of Visit *</label>
            <input
              type="text"
              required
              placeholder="e.g. Reading room research reference"
              value={form.purposeOfVisit}
              onChange={(e) => setForm({ ...form, purposeOfVisit: e.target.value })}
              className="input-field text-xs w-full"
            />
          </div>
        </form>

        {/* Fixed Footer */}
        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070d19]/60 shrink-0">
          <button type="button" onClick={onClose} className="btn btn-secondary text-xs rounded-xl">
            Cancel
          </button>
          <button type="submit" form="guest-add-form" disabled={submitting} className="btn btn-primary text-xs rounded-xl">
            {submitting ? 'Registering...' : 'Register Visitor'}
          </button>
        </div>
      </div>
    </div>
  );
}
