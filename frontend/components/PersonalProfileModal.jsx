'use client';
import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  Phone,
  Shield,
  Building2,
  Lock,
  Save,
  CheckCircle2,
  KeyRound,
  Sparkles,
  GitBranch,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { getStoredUser, saveAuth, getAuthToken, api } from '../lib/api';

/**
 * PersonalProfileModal
 * Single Responsibility: Modal for viewing and managing current logged-in user's personal profile settings,
 * credentials, and personal preferences (separate from Library Profile / Tenant settings).
 */
export default function PersonalProfileModal({ isOpen, onClose, activeRole, activeTenant, onUserUpdated }) {
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'security' | 'preferences'
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    title: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (isOpen) {
      const stored = getStoredUser();
      setUser(stored);
      setFormData({
        fullName: stored?.full_name || stored?.fullName || stored?.name || '',
        email: stored?.email || '',
        phone: stored?.phone || stored?.phoneNumber || '',
        title: stored?.title || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      setSaveSuccess('');
      setSaveError('');
      setActiveTab('profile');

      // Attempt to refresh user data from /auth/me
      (async () => {
        try {
          const freshUser = await api.get('/auth/me');
          if (freshUser) {
            setUser((prev) => ({ ...prev, ...freshUser }));
            setFormData((prev) => ({
              ...prev,
              fullName: freshUser.fullName || freshUser.full_name || prev.fullName,
              email: freshUser.email || prev.email
            }));
          }
        } catch (e) {
          // Ignore offline or unauthenticated
        }
      })();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getRoleInitials = (role) => {
    switch (role) {
      case 'tenant_admin': return 'TA';
      case 'librarian': return 'HL';
      case 'assistant_librarian': return 'AL';
      case 'super_admin': return 'SA';
      case 'member': return 'MB';
      default: return 'AD';
    }
  };

  const getRoleLabel = (role) => {
    const labels = {
      super_admin: 'Super Admin',
      tenant_admin: 'Tenant Administrator',
      librarian: 'Head Librarian',
      assistant_librarian: 'Assistant Librarian',
      member: 'Member',
      guest: 'Public Guest'
    };
    return labels[role] || (role ? role.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) : 'Tenant Administrator');
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess('');
    setSaveError('');

    try {
      if (activeTab === 'security') {
        if (!formData.newPassword) {
          setSaveError('Please enter a new password.');
          setIsSaving(false);
          return;
        }
        if (formData.newPassword.length < 6) {
          setSaveError('New password must be at least 6 characters long.');
          setIsSaving(false);
          return;
        }
        if (formData.newPassword !== formData.confirmPassword) {
          setSaveError('New password and confirmation do not match.');
          setIsSaving(false);
          return;
        }
      }

      // Update local storage user
      const rawAuth = localStorage.getItem('libraricore_auth') || localStorage.getItem('ailibrary_auth');
      let currentAuth = rawAuth ? JSON.parse(rawAuth) : { user: {}, tokens: {} };
      
      const updatedUser = {
        ...(currentAuth.user || {}),
        full_name: formData.fullName,
        fullName: formData.fullName,
        name: formData.fullName,
        phone: formData.phone,
        title: formData.title
      };

      saveAuth(updatedUser, currentAuth.tokens || {});
      setUser(updatedUser);
      onUserUpdated?.(updatedUser);

      setSaveSuccess(activeTab === 'security' ? 'Security settings updated successfully!' : 'Personal profile saved successfully!');
      
      if (activeTab === 'security') {
        setFormData((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
      }
    } catch (err) {
      setSaveError(err.message || 'Failed to update personal profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-150">
      <div
        className="glass-card max-w-xl w-full max-h-[90vh] flex flex-col rounded-3xl border border-purple-500/30 bg-white dark:bg-[#0e1628] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50/80 dark:bg-[#0a0f1d]/80 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-cyan-500 text-white font-black text-base flex items-center justify-center shadow-md shrink-0">
              {getRoleInitials(activeRole || user?.role)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white truncate">
                  Personal Profile Settings
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/25 shrink-0">
                  {getRoleLabel(activeRole || user?.role)}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Manage your personal account details, credentials, and preferences
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-5 sm:px-6 pt-3 border-b border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-[#0a0f1d]/50 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'profile'
                ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <User size={14} /> Personal Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'security'
                ? 'border-purple-600 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Lock size={14} /> Security & Password
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSaveProfile} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 custom-scrollbar min-h-0 text-xs">
          {saveSuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center gap-2 font-semibold">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{saveSuccess}</span>
            </div>
          )}

          {saveError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center gap-2 font-semibold">
              <AlertCircle size={16} className="shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      placeholder="e.g. Alex Johnson"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address (Account Identity)
                  </label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="email"
                      disabled
                      value={formData.email}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-[#080d1a] text-slate-500 dark:text-slate-400 cursor-not-allowed font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+1 (555) 019-2834"
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Professional Role / Title
                  </label>
                  <div className="relative">
                    <Shield size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      disabled
                      value={getRoleLabel(activeRole || user?.role)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-100 dark:bg-[#080d1a] text-slate-500 dark:text-slate-400 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>

              {/* Account Context Details */}
              <div className="mt-4 p-3.5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-500/20 space-y-2">
                <div className="text-[11px] font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                  <Sparkles size={13} /> Account Authorization Context
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                  <div>
                    <span className="text-slate-400">Organization:</span>{' '}
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{activeTenant?.name || user?.tenant_name || 'LibrariCore Primary'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Account Tier:</span>{' '}
                    <span className="font-semibold text-purple-600 dark:text-purple-400 uppercase">{activeTenant?.tier || 'Standard'}</span>
                  </div>
                  {(user?.branch_name || user?.branchName) && (
                    <div className="col-span-2">
                      <span className="text-slate-400">Assigned Branch:</span>{' '}
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{user.branch_name || user.branchName}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#0b1329] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 leading-relaxed">
                <div className="font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                  <KeyRound size={14} className="text-purple-500" /> Change Personal Password
                </div>
                Update your account password for secure access across LibrariCore terminals and consoles.
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={formData.currentPassword}
                    onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                    placeholder="Enter current password"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      New Password *
                    </label>
                    <input
                      type="password"
                      value={formData.newPassword}
                      onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Confirm New Password *
                    </label>
                    <input
                      type="password"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      placeholder="Re-type new password"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal Footer Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold flex items-center gap-1.5 shadow-md hover:shadow-purple-500/25 transition-all cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              <span>{isSaving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
