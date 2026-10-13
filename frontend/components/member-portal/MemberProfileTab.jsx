'use client';
import React from 'react';
import { Bell, Lock, LogOut } from 'lucide-react';

export default function MemberProfileTab({
  profile = {},
  profileForm,
  setProfileForm,
  handleSaveProfile,
  isUpdatingProfile,
  preferences,
  setPreferences,
  handleSavePreferences,
  isSavingPreferences,
  resetPasswordForm,
  setShowPasswordModal,
  handleLogout
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Personal & Contact Details */}
      <div className="lg:col-span-2 bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3">
          Personal & Contact Information
        </h3>
        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1 text-slate-500">Full Name (Locked)</label>
              <input type="text" disabled value={profile.name || ''} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 font-bold" />
            </div>
            <div>
              <label className="block font-bold mb-1 text-slate-500">Email Address (Locked)</label>
              <input type="email" disabled value={profile.email || ''} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 font-bold" />
            </div>
            <div>
              <label className="block font-bold mb-1">Phone Number</label>
              <input type="text" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">Pincode / Postal Code</label>
              <input type="text" value={profileForm.pincode} onChange={(e) => setProfileForm({ ...profileForm, pincode: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1">Street Address</label>
            <textarea rows={2} value={profileForm.address} onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1">City</label>
              <input type="text" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
            <div>
              <label className="block font-bold mb-1">State / Region</label>
              <input type="text" value={profileForm.state} onChange={(e) => setProfileForm({ ...profileForm, state: e.target.value })} className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]" />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button type="submit" disabled={isUpdatingProfile} className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 shadow-md">
              {isUpdatingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>

      {/* Membership Metadata, Notification Preferences & Security */}
      <div className="space-y-6">
        {/* Membership Overview Card */}
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3 text-xs">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">
            Membership Summary
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Plan:</span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">{profile.membershipPlan || 'Standard Scholar'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Branch:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{profile.branchName || 'Main Campus'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Card ID:</span>
              <span className="font-mono font-bold text-slate-900 dark:text-white">{profile.cardNumber || 'LC-98214'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Max Allowed Books:</span>
              <span className="font-bold text-slate-900 dark:text-white">{profile.allowedBooks || 5}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Expiry Date:</span>
              <span className="font-semibold text-slate-900 dark:text-white">{profile.expiryDate ? new Date(profile.expiryDate).toLocaleDateString() : 'Annual Active'}</span>
            </div>
          </div>
        </div>

        {/* Notification Preferences Card */}
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3 text-xs">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2 flex items-center gap-1.5">
            <Bell size={15} className="text-indigo-600" /> Notification Channels
          </h3>
          <form onSubmit={handleSavePreferences} className="space-y-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.inAppEnabled}
                onChange={(e) => setPreferences({ ...preferences, inAppEnabled: e.target.checked })}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>In-App Alerts (Due soon, Overdue, Reservations)</span>
            </label>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.emailEnabled}
                onChange={(e) => setPreferences({ ...preferences, emailEnabled: e.target.checked })}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span>Email Notifications & Invoices</span>
            </label>
            <button
              type="submit"
              disabled={isSavingPreferences}
              className="w-full mt-2 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              {isSavingPreferences ? 'Saving...' : 'Save Preferences'}
            </button>
          </form>
        </div>

        {/* Password & Security Actions */}
        <div className="bg-white dark:bg-[#111a30] rounded-3xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-3">
          <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">
            Account Security
          </h3>
          <p className="text-xs text-slate-500">Protect your library account with strong password credentials.</p>
          <button
            onClick={() => {
              resetPasswordForm();
              setShowPasswordModal(true);
            }}
            className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 flex items-center justify-center gap-1.5 transition"
          >
            <Lock size={14} /> Change Account Password
          </button>
          <button
            onClick={handleLogout}
            className="w-full py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center justify-center gap-1.5 transition"
          >
            <LogOut size={14} /> Sign Out of Member Account
          </button>
        </div>
      </div>
    </div>
  );
}
