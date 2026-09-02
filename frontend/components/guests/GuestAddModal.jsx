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
  onSubmit
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <UserPlus size={18} className="text-purple-600" /> Register Walk-in Visitor
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3 text-xs">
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

          <div className="grid grid-cols-2 gap-3">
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

          <div className="grid grid-cols-2 gap-3">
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

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={onClose} className="btn btn-secondary text-xs rounded-xl">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn btn-primary text-xs rounded-xl">
              {submitting ? 'Registering...' : 'Register Visitor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
