'use client';
import React from 'react';
import { Building2, Save, Globe, Clock, MapPin } from 'lucide-react';

/**
 * GeneralSettingsTab
 * Single Responsibility: Form controls for library identity, contact information, timezone, currency, and operating hours.
 */
export default function GeneralSettingsTab({ form, onChange, onSubmit, isSaving }) {
  return (
    <form onSubmit={onSubmit} className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-4xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Building2 className="text-purple-600 dark:text-purple-400" size={18} />
          Library Identity & Global Information
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure organization branding, direct contact channels, localization standards, and library branch operating schedules.
        </p>
      </div>

      {/* Basic Identity */}
      <div className="space-y-4">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Identity & Branding</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Library Name *</label>
            <input
              type="text"
              required
              value={form.libraryName || ''}
              onChange={(e) => onChange({ libraryName: e.target.value })}
              placeholder="Central University Library"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500/30"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Library Code / Slug</label>
            <input
              type="text"
              value={form.code || ''}
              onChange={(e) => onChange({ code: e.target.value })}
              placeholder="LIB-MAIN"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500/30"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Description / Tagline</label>
            <textarea
              rows={2}
              value={form.description || ''}
              onChange={(e) => onChange({ description: e.target.value })}
              placeholder="Premier academic research library and public knowledge repository."
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500/30 resize-none"
            />
          </div>
        </div>
      </div>

      {/* Contact Channels */}
      <div className="space-y-4 pt-2">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Contact & Location</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Official Email</label>
            <input
              type="email"
              value={form.email || ''}
              onChange={(e) => onChange({ email: e.target.value })}
              placeholder="contact@library.org"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Contact Phone</label>
            <input
              type="text"
              value={form.phone || ''}
              onChange={(e) => onChange({ phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Public Website</label>
            <input
              type="text"
              value={form.website || ''}
              onChange={(e) => onChange({ website: e.target.value })}
              placeholder="https://library.edu"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Campus / Physical Address</label>
            <input
              type="text"
              value={form.address || ''}
              onChange={(e) => onChange({ address: e.target.value })}
              placeholder="Sector 4, Academic Enclave, Knowledge Park"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">City</label>
            <input
              type="text"
              value={form.city || ''}
              onChange={(e) => onChange({ city: e.target.value })}
              placeholder="Bangalore"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">State / Province</label>
            <input
              type="text"
              value={form.state || ''}
              onChange={(e) => onChange({ state: e.target.value })}
              placeholder="Karnataka"
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Country</label>
            <input
              type="text"
              value={form.country || 'India'}
              onChange={(e) => onChange({ country: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Localization & Schedule */}
      <div className="space-y-4 pt-2">
        <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Localization & Hours</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Timezone</label>
            <select
              value={form.timezone || 'Asia/Kolkata'}
              onChange={(e) => onChange({ timezone: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white cursor-pointer"
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
              <option value="UTC">UTC (GMT +0:00)</option>
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
              <option value="Europe/London">Europe/London (BST)</option>
              <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
              <option value="Asia/Dubai">Asia/Dubai (GST)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Currency</label>
            <select
              value={form.currency || 'INR'}
              onChange={(e) => onChange({ currency: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white cursor-pointer"
            >
              <option value="INR">INR (₹ Indian Rupee)</option>
              <option value="USD">USD ($ US Dollar)</option>
              <option value="EUR">EUR (€ Euro)</option>
              <option value="GBP">GBP (£ British Pound)</option>
              <option value="AUD">AUD ($ Australian Dollar)</option>
              <option value="AED">AED (د.إ UAE Dirham)</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Opening Time</label>
            <input
              type="time"
              value={form.openingTime ? form.openingTime.slice(0, 5) : '09:00'}
              onChange={(e) => onChange({ openingTime: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Closing Time</label>
            <input
              type="time"
              value={form.closingTime ? form.closingTime.slice(0, 5) : '18:00'}
              onChange={(e) => onChange({ closingTime: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white flex items-center gap-1.5 shadow-md cursor-pointer transition disabled:opacity-50"
        >
          <Save size={14} /> {isSaving ? 'Saving...' : 'Save Profile Settings'}
        </button>
      </div>
    </form>
  );
}
