import React, { useState } from 'react';
import { UserPlus, X, AlertCircle, CheckCircle2, ShieldCheck, Clock, LogIn } from 'lucide-react';

function toLocalDatetimeString(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * GuestAddModal
 * Single Responsibility: Modal form for registering a new walk-in guest visitor with mandatory Government ID, strict 10-digit phone number validation, and configurable Check-in / Check-out timing.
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
  const [localError, setLocalError] = useState('');

  if (!isOpen) return null;

  const handlePhoneChange = (e) => {
    const rawVal = e.target.value;
    // Allow digits only (0–9), maximum of 10 digits
    const digitsOnly = rawVal.replace(/\D/g, '').slice(0, 10);
    setForm({ ...form, phone: digitsOnly });
    if (localError) setLocalError('');
  };

  const handlePhonePaste = (e) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    // Allow digits only (0–9), maximum of 10 digits
    const digitsOnly = pastedText.replace(/\D/g, '').slice(0, 10);
    setForm({ ...form, phone: digitsOnly });
    if (localError) setLocalError('');
  };

  const handleAddHours = (hoursToAdd) => {
    const baseDate = form.checkInTime ? new Date(form.checkInTime) : new Date();
    const futureDate = new Date(baseDate.getTime() + hoursToAdd * 60 * 60 * 1000);
    setForm({
      ...form,
      expectedCheckOutTime: toLocalDatetimeString(futureDate)
    });
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setLocalError('');

    // Full name validation
    if (!form.fullName || !form.fullName.trim()) {
      setLocalError('Full Name is required.');
      return;
    }

    // Government ID validation (Mandatory)
    const idVal = form.identificationNumber || form.governmentId || '';
    if (!idVal || !idVal.trim()) {
      setLocalError('Government ID is required for walk-in visitor registration.');
      return;
    }

    // Phone validation: if provided, must be exactly 10 digits
    if (form.phone && form.phone.trim().length > 0) {
      if (form.phone.trim().length !== 10 || !/^\d{10}$/.test(form.phone.trim())) {
        setLocalError('Phone Number must be exactly 10 digits (0–9). Letters and special characters are not allowed.');
        return;
      }
    }

    // Purpose of visit validation
    if (!form.purposeOfVisit || !form.purposeOfVisit.trim()) {
      setLocalError('Purpose of Visit is required.');
      return;
    }

    // Check-in and check-out time validation
    if (form.checkInTime && form.expectedCheckOutTime) {
      const inTime = new Date(form.checkInTime);
      const outTime = new Date(form.expectedCheckOutTime);
      if (outTime <= inTime) {
        setLocalError('Expected Check-out Time must be later than Check-in Time.');
        return;
      }
    }

    onSubmit(e);
  };

  const phoneLen = (form.phone || '').length;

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
        <form id="guest-add-form" autoComplete="off" onSubmit={handleFormSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-3.5 text-xs">
          {localError && (
            <div className="p-3 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2 shadow-sm animate-shake">
              <AlertCircle size={15} className="shrink-0" />
              <span>{localError}</span>
            </div>
          )}

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Full Name *</label>
            <input
              type="text"
              required
              placeholder="Visitor full name"
              value={form.fullName}
              onChange={(e) => {
                setForm({ ...form, fullName: e.target.value });
                if (localError) setLocalError('');
              }}
              className="input-field text-xs w-full"
            />
          </div>

          {/* Government ID & Identification Type (MANDATORY) */}
          <div className="p-3.5 rounded-2xl bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200/70 dark:border-purple-900/40 space-y-2.5">
            <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-300 font-bold">
              <ShieldCheck size={14} className="text-purple-600" />
              <span>Government ID & Identity Verification *</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">ID Document Type *</label>
                <select
                  value={form.identificationType || 'government_id'}
                  onChange={(e) => {
                    setForm({ ...form, identificationType: e.target.value });
                    if (localError) setLocalError('');
                  }}
                  className="input-field text-xs w-full font-semibold bg-white dark:bg-[#111a30]"
                >
                  <option value="government_id">Government Issued ID</option>
                  <option value="national_id">National ID / Aadhaar</option>
                  <option value="passport">Passport</option>
                  <option value="driving_license">Driver&apos;s License</option>
                  <option value="voter_id">Voter ID</option>
                  <option value="student_id">Institutional / Student ID</option>
                  <option value="other">Other Official ID</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Government ID Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GOV-8941204 or DL-XXXX"
                  value={form.identificationNumber || form.governmentId || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm({ ...form, identificationNumber: val, governmentId: val });
                    if (localError) setLocalError('');
                  }}
                  className="input-field text-xs w-full font-mono bg-white dark:bg-[#111a30]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Email Address</label>
              <input
                type="email"
                placeholder="visitor@domain.com"
                value={form.email}
                onChange={(e) => {
                  setForm({ ...form, email: e.target.value });
                  if (localError) setLocalError('');
                }}
                className="input-field text-xs w-full"
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Phone Number</label>
                {phoneLen > 0 && (
                  <span className={`text-[10px] font-bold ${phoneLen === 10 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {phoneLen}/10 digits
                  </span>
                )}
              </div>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{10}"
                maxLength={10}
                placeholder="9876543210 (10 digits)"
                value={form.phone || ''}
                onChange={handlePhoneChange}
                onPaste={handlePhonePaste}
                className="input-field text-xs w-full font-mono"
              />
              {phoneLen > 0 && phoneLen < 10 && (
                <p className="text-[10px] text-amber-500 mt-1 flex items-center gap-1 font-semibold">
                  <AlertCircle size={11} /> 10 digits required ({phoneLen}/10 entered)
                </p>
              )}
              {phoneLen === 10 && (
                <p className="text-[10px] text-emerald-500 mt-1 flex items-center gap-1 font-semibold">
                  <CheckCircle2 size={11} /> Valid 10-digit number
                </p>
              )}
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
              onChange={(e) => {
                setForm({ ...form, purposeOfVisit: e.target.value });
                if (localError) setLocalError('');
              }}
              className="input-field text-xs w-full"
            />
          </div>

          {/* ── Check-In & Check-Out Timing Options ── */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                <Clock size={14} className="text-purple-600" />
                <span>Visit Schedule & Check-In Timing</span>
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.autoCheckIn !== false}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setForm({
                      ...form,
                      autoCheckIn: checked,
                      checkInTime: checked ? (form.checkInTime || toLocalDatetimeString(new Date())) : ''
                    });
                  }}
                  className="rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                />
                <span className="text-[11px] font-bold text-purple-600 dark:text-purple-400">
                  Check-in Immediately
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Check-In Time</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, checkInTime: toLocalDatetimeString(new Date()) })}
                    className="text-[10px] font-bold text-purple-600 dark:text-purple-400 hover:underline"
                  >
                    Now
                  </button>
                </div>
                <input
                  type="datetime-local"
                  value={form.checkInTime || ''}
                  onChange={(e) => setForm({ ...form, checkInTime: e.target.value })}
                  className="input-field text-xs w-full font-mono bg-white dark:bg-[#111a30]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Expected Check-Out Time</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, expectedCheckOutTime: '' })}
                    className="text-[10px] font-bold text-slate-400 hover:text-slate-600 hover:underline"
                  >
                    Clear
                  </button>
                </div>
                <input
                  type="datetime-local"
                  value={form.expectedCheckOutTime || ''}
                  onChange={(e) => setForm({ ...form, expectedCheckOutTime: e.target.value })}
                  className="input-field text-xs w-full font-mono bg-white dark:bg-[#111a30]"
                />
              </div>
            </div>

            {/* Quick Duration Chips */}
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
              <span className="text-[10px] font-bold text-slate-400">Quick Duration:</span>
              {[1, 2, 4, 8].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => handleAddHours(hrs)}
                  className="px-2 py-0.5 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 font-bold text-[10px] transition cursor-pointer"
                >
                  +{hrs}h
                </button>
              ))}
            </div>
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


