import React, { useState, useEffect } from 'react';
import { X, AlertCircle, Eye, EyeOff } from 'lucide-react';

/**
 * MemberFormModal
 * Single Responsibility: Renders Add or Edit member modal form with inline validation.
 */
export default function MemberFormModal({
  isOpen,
  isEdit = false,
  formData,
  setFormData,
  formError,
  plans = [],
  branches = [],
  isSubmitting,
  onClose,
  onSubmit
}) {
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFieldErrors({});
      setTouched({});
      setShowPassword(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const validateField = (name, value) => {
    let err = '';
    const trimmed = (value || '').trim();

    if (name === 'name') {
      if (!trimmed) err = 'Full name is required';
      else if (trimmed.length < 2) err = 'Name must be at least 2 characters';
    } else if (name === 'email') {
      if (!trimmed) err = 'Email address is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        err = 'Please enter a valid email address';
      }
    } else if (name === 'phone') {
      if (trimmed) {
        const digits = trimmed.replace(/\D/g, '');
        if (digits.length !== 10) {
          err = 'Mobile number must be exactly 10 digits';
        }
      }
    } else if (name === 'password') {
      if (!isEdit) {
        if (!trimmed) {
          err = 'Password is required for member login';
        } else if (trimmed.length < 6) {
          err = 'Password must be at least 6 characters long';
        }
      } else if (trimmed && trimmed.length < 6) {
        err = 'Password must be at least 6 characters long';
      }
    }
    return err;
  };

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const err = validateField(field, formData[field]);
    setFieldErrors(prev => ({ ...prev, [field]: err }));
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const err = validateField(field, value);
      setFieldErrors(prev => ({ ...prev, [field]: err }));
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const errors = {
      name: validateField('name', formData.name),
      email: validateField('email', formData.email),
      phone: validateField('phone', formData.phone),
      password: validateField('password', formData.password)
    };

    setTouched({ name: true, email: true, phone: true, password: true });
    setFieldErrors(errors);

    const hasErrors = Object.values(errors).some(Boolean);
    if (hasErrors) {
      return;
    }

    onSubmit(e);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-[#111a30] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-[#1e293b] shadow-2xl flex flex-col max-h-[90vh] my-auto overflow-hidden">
        {/* Modal Header */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
            {isEdit ? 'Edit Member Profile' : 'Register New Member'}
          </h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="member-form" onSubmit={handleFormSubmit} autoComplete="off" className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar min-h-0">
          {formError && (
            <div className="p-3.5 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80 flex items-start gap-2.5">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">{formError}</div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            {/* Full Name */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                autoComplete="off"
                value={formData.name || ''}
                onChange={(e) => handleChange('name', e.target.value)}
                onBlur={() => handleBlur('name')}
                placeholder="Enter full name"
                className={`w-full p-2.5 rounded-xl border ${fieldErrors.name ? 'border-rose-500 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 dark:border-slate-800'} bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white placeholder:text-slate-400/60 focus:outline-none focus:ring-1 focus:ring-purple-500 transition`}
              />
              {fieldErrors.name && (
                <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.name}</p>
              )}
            </div>

            {/* Email Address */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                required
                autoComplete="off"
                value={formData.email || ''}
                onChange={(e) => handleChange('email', e.target.value)}
                onBlur={() => handleBlur('email')}
                placeholder="Enter email address"
                className={`w-full p-2.5 rounded-xl border ${fieldErrors.email ? 'border-rose-500 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 dark:border-slate-800'} bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white placeholder:text-slate-400/60 focus:outline-none focus:ring-1 focus:ring-purple-500 transition`}
              />
              {fieldErrors.email && (
                <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.email}</p>
              )}
            </div>

            {/* Phone Number */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Mobile Number</label>
              <input
                type="tel"
                maxLength={10}
                autoComplete="off"
                value={formData.phone || ''}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 10);
                  handleChange('phone', digitsOnly);
                }}
                onBlur={() => handleBlur('phone')}
                placeholder="Enter 10-digit mobile number"
                className={`w-full p-2.5 rounded-xl border ${fieldErrors.phone ? 'border-rose-500 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 dark:border-slate-800'} bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white placeholder:text-slate-400/60 focus:outline-none focus:ring-1 focus:ring-purple-500 transition`}
              />
              {fieldErrors.phone ? (
                <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.phone}</p>
              ) : (
                <p className="text-[10px] text-slate-400 mt-0.5">10-digit mobile number</p>
              )}
            </div>

            {/* Membership Plan */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Membership Plan</label>
              <select
                value={formData.membershipPlanId || ''}
                onChange={(e) => handleChange('membershipPlanId', e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500 transition"
              >
                <option value="">Standard Membership</option>
                {plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <p className="text-[10px] text-slate-400 mt-0.5">Determines loan allowance</p>
            </div>

            {/* Branch Selection */}
            {branches.length > 0 && (
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Branch</label>
                <select
                  value={formData.branchId || ''}
                  onChange={(e) => handleChange('branchId', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-purple-500 transition"
                >
                  <option value="">Default / Main Branch</option>
                  {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
            )}

            {/* Password (New Member: Compulsory; Edit Member: Optional) */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isEdit ? 'New Password (Optional)' : 'Member Password'} <span className={isEdit ? 'hidden' : 'text-rose-500'}>*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required={!isEdit}
                  autoComplete="new-password"
                  value={formData.password || ''}
                  onChange={(e) => handleChange('password', e.target.value)}
                  onBlur={() => handleBlur('password')}
                  placeholder={isEdit ? 'Leave blank to keep unchanged' : 'Enter password (min. 6 characters)'}
                  className={`w-full p-2.5 pr-9 rounded-xl border ${fieldErrors.password ? 'border-rose-500 focus:ring-rose-500 bg-rose-50/20' : 'border-slate-200 dark:border-slate-800'} bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white placeholder:text-slate-400/60 focus:outline-none focus:ring-1 focus:ring-purple-500 transition`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="text-[11px] text-rose-500 font-semibold mt-1">{fieldErrors.password}</p>
              ) : (
                <p className="text-[10px] text-slate-400 mt-0.5">Used for Member Portal &amp; Kiosk login</p>
              )}
            </div>
          </div>
        </form>

        {/* Action Footer */}
        <div className="flex justify-end gap-2.5 px-5 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-[#0b1329]/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="member-form"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-purple-600 text-white hover:bg-purple-500 disabled:opacity-50 transition shadow-sm"
          >
            {isSubmitting ? 'Saving...' : 'Save Member Record'}
          </button>
        </div>
      </div>
    </div>
  );
}
