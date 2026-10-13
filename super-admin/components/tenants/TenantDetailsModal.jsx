'use client';
import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  Users,
  BookOpen,
  GitBranch,
  Shield,
  KeyRound,
  Mail,
  Phone,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  AlertCircle,
  Lock,
  Layers,
  Sparkles,
  CreditCard,
  UserCheck,
  UserX,
  X
} from 'lucide-react';
import { api } from '../../lib/api';

export default function TenantDetailsModal({
  tenantId,
  isOpen,
  onClose,
  onTenantUpdated
}) {
  const [details, setDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('credentials'); // 'credentials' | 'users' | 'branches' | 'stats'

  // Admin password reset state
  const [newPassword, setNewPassword] = useState('');
  const [selectedUserForReset, setSelectedUserForReset] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [passwordSuccessMessage, setPasswordSuccessMessage] = useState('');
  const [passwordErrorMessage, setPasswordErrorMessage] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  const fetchTenantDetails = useCallback(async () => {
    if (!tenantId) return;
    setIsLoading(true);
    setError('');
    try {
      const res = await api.get(`/platform/tenants/${tenantId}`);
      setDetails(res);
    } catch (err) {
      setError(err.message || 'Failed to load tenant details');
    } finally {
      setIsLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    if (isOpen && tenantId) {
      fetchTenantDetails();
      setNewPassword('');
      setSelectedUserForReset(null);
      setPasswordSuccessMessage('');
      setPasswordErrorMessage('');
      setActiveTab('credentials');
    }
  }, [isOpen, tenantId, fetchTenantDetails]);

  const handleCopy = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 2500);
  };

  const handleGeneratePassword = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*';
    let generated = '';
    for (let i = 0; i < 12; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(generated);
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setPasswordErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setIsResettingPassword(true);
    setPasswordSuccessMessage('');
    setPasswordErrorMessage('');
    try {
      const body = { newPassword };
      if (selectedUserForReset) {
        body.userId = selectedUserForReset.id;
      }
      const res = await api.post(`/platform/tenants/${tenantId}/reset-admin-password`, body);
      setPasswordSuccessMessage(res.message || 'Password updated successfully!');
      if (onTenantUpdated) onTenantUpdated();
    } catch (err) {
      setPasswordErrorMessage(err.message || 'Failed to update password');
    } finally {
      setIsResettingPassword(false);
    }
  };

  if (!isOpen) return null;

  const primaryAdmin = details?.users?.find(u => u.role === 'tenant_admin') || details?.users?.[0];

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="glass-card w-[860px] max-w-full max-h-[92vh] overflow-hidden flex flex-col bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl rounded-2xl">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-start justify-between bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold shrink-0 border border-indigo-500/20">
              <Building2 size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-lg text-slate-900 dark:text-white leading-tight">
                  {details?.name || 'Tenant Details'}
                </h3>
                {details && (
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    details.isActive ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10' : 'text-rose-500 bg-rose-500/10'
                  }`}>
                    {details.isActive ? 'Active' : 'Suspended'}
                  </span>
                )}
                {details?.tier && (
                  <span className="badge badge-premium text-[10px] capitalize">
                    {details.tier} Plan
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
                <span>{details?.subdomain}.libraricore.com</span>
                <button
                  onClick={() => handleCopy(`${details?.subdomain}.libraricore.com`, 'subdomain')}
                  className="hover:text-indigo-400 transition"
                  title="Copy Subdomain"
                >
                  {copiedKey === 'subdomain' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary text-xs p-2 rounded-xl shrink-0"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-slate-200 dark:border-white/10 bg-slate-50/30 dark:bg-white/[0.01] text-xs font-bold overflow-x-auto">
          <button
            onClick={() => setActiveTab('credentials')}
            className={`pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'credentials'
                ? 'border-indigo-500 text-indigo-600 dark:text-cyan-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <KeyRound size={14} /> Admin Credentials & Logins
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'users'
                ? 'border-indigo-500 text-indigo-600 dark:text-cyan-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users size={14} /> All Registered Users ({details?.users?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('branches')}
            className={`pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'branches'
                ? 'border-indigo-500 text-indigo-600 dark:text-cyan-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GitBranch size={14} /> Branches ({details?.branches?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`pb-2.5 px-3 border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'stats'
                ? 'border-indigo-500 text-indigo-600 dark:text-cyan-400'
                : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen size={14} /> Catalog & Stats
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {isLoading ? (
            <div className="py-16 text-center text-xs text-slate-400 flex flex-col items-center justify-center gap-2">
              <RefreshCw size={24} className="animate-spin text-indigo-500" />
              <span>Fetching tenant records and credentials...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs">
              {error}
            </div>
          ) : (
            <>
              {/* TAB 1: Credentials & Password Management */}
              {activeTab === 'credentials' && (
                <div className="space-y-5">
                  {/* Primary Admin Info Card */}
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-4">
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-white/10 pb-3">
                      <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                        <Shield size={16} className="text-indigo-500" />
                        Primary Tenant Administrator
                      </div>
                      <button
                        onClick={() => {
                          const creds = `Organization: ${details?.name}\nSubdomain: ${details?.subdomain}.libraricore.com\nUsername / Email: ${primaryAdmin?.email || 'N/A'}\nRole: ${primaryAdmin?.role || 'tenant_admin'}${newPassword ? `\nPassword: ${newPassword}` : ''}`;
                          handleCopy(creds, 'allCreds');
                        }}
                        className="btn btn-secondary text-xs py-1 px-3 rounded-lg flex items-center gap-1.5 text-indigo-600 dark:text-cyan-400"
                      >
                        {copiedKey === 'allCreds' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                        {copiedKey === 'allCreds' ? 'Copied to Clipboard!' : 'Copy Login Details'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold text-[11px] block">Full Name</span>
                        <p className="font-bold text-slate-900 dark:text-white">{primaryAdmin?.fullName || 'N/A'}</p>
                      </div>

                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold text-[11px] block">Username / Admin Email</span>
                        <div className="flex items-center gap-2">
                          <p className="font-mono font-bold text-indigo-600 dark:text-cyan-400 truncate">{primaryAdmin?.email || 'N/A'}</p>
                          <button
                            onClick={() => handleCopy(primaryAdmin?.email, 'adminEmail')}
                            className="text-slate-400 hover:text-white transition"
                            title="Copy Email"
                          >
                            {copiedKey === 'adminEmail' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold text-[11px] block">Phone Number</span>
                        <p className="font-medium text-slate-700 dark:text-slate-300">{primaryAdmin?.phoneNumber || 'Not configured'}</p>
                      </div>

                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold text-[11px] block">Branch Assignment</span>
                        <p className="font-medium text-slate-700 dark:text-slate-300">{primaryAdmin?.branchName || 'Main Branch'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Reset Password Form */}
                  <form onSubmit={handleResetPassword} className="p-5 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 space-y-4">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <KeyRound size={16} className="text-indigo-500" />
                        Set or Reset Tenant User Password
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Directly set a new password for the primary administrator or any user in this tenant workspace.
                      </p>
                    </div>

                    {/* Target User Selector */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Select Target User Account
                      </label>
                      <select
                        className="input-field text-xs"
                        value={selectedUserForReset?.id || ''}
                        onChange={(e) => {
                          const u = details?.users?.find(usr => usr.id === e.target.value);
                          setSelectedUserForReset(u || null);
                        }}
                      >
                        <option value="">Default: Primary Admin ({primaryAdmin?.fullName || primaryAdmin?.email})</option>
                        {details?.users?.map(u => (
                          <option key={u.id} value={u.id}>
                            {u.fullName} — {u.email} ({u.role})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Password Input & Generator */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        New Password
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            className="input-field font-mono text-xs pr-10"
                            placeholder="Enter new password (min 6 characters)..."
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                          >
                            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleGeneratePassword}
                          className="btn btn-secondary text-xs px-3 rounded-xl flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Sparkles size={13} className="text-amber-400" /> Generate Secure
                        </button>
                      </div>
                    </div>

                    {passwordSuccessMessage && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                        <Check size={14} className="shrink-0" />
                        <span>{passwordSuccessMessage}</span>
                      </div>
                    )}

                    {passwordErrorMessage && (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
                        <AlertCircle size={14} className="shrink-0" />
                        <span>{passwordErrorMessage}</span>
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={isResettingPassword || !newPassword}
                        className="btn btn-primary text-xs px-4 py-2 rounded-xl"
                      >
                        {isResettingPassword ? 'Updating Password...' : 'Save & Apply New Password'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 2: All Users in Tenant */}
              {activeTab === 'users' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-500">
                      Showing all registered accounts in <strong>{details.name}</strong>
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
                    <table className="w-full text-left text-xs align-middle">
                      <thead className="bg-slate-50 dark:bg-white/[0.03] text-slate-500 font-bold uppercase text-[10px]">
                        <tr>
                          <th className="px-3.5 py-2.5">User</th>
                          <th className="px-3.5 py-2.5">Email / Username</th>
                          <th className="px-3.5 py-2.5">Role</th>
                          <th className="px-3.5 py-2.5">Branch</th>
                          <th className="px-3.5 py-2.5">Status</th>
                          <th className="px-3.5 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-white/5">
                        {details.users?.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-slate-400">No users found for this tenant.</td>
                          </tr>
                        ) : (
                          details.users?.map((u) => (
                            <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                              <td className="px-3.5 py-2.5 font-bold text-slate-900 dark:text-white">
                                {u.fullName}
                              </td>
                              <td className="px-3.5 py-2.5 font-mono text-indigo-600 dark:text-cyan-400">
                                {u.email}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  u.role === 'tenant_admin' ? 'bg-purple-500/10 text-purple-500' :
                                  u.role === 'librarian' ? 'bg-indigo-500/10 text-indigo-500' :
                                  u.role === 'assistant_librarian' ? 'bg-cyan-500/10 text-cyan-500' :
                                  'bg-slate-500/10 text-slate-400'
                                }`}>
                                  {u.role}
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-500">
                                {u.branchName || 'Main'}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <span className={`text-[10px] font-bold ${u.isActive ? 'text-emerald-500' : 'text-rose-500'}`}>
                                  {u.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5 text-right">
                                <button
                                  onClick={() => {
                                    setSelectedUserForReset(u);
                                    setActiveTab('credentials');
                                    handleGeneratePassword();
                                  }}
                                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                >
                                  Reset Password
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 3: Branches */}
              {activeTab === 'branches' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {details.branches?.length === 0 ? (
                      <div className="col-span-full py-8 text-center text-slate-400 text-xs">No branches configured.</div>
                    ) : (
                      details.branches?.map((b) => (
                        <div key={b.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-1.5 text-xs">
                          <div className="flex justify-between items-center">
                            <h5 className="font-bold text-slate-900 dark:text-white">{b.name}</h5>
                            <span className="font-mono text-[10px] font-bold text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded-md">{b.code}</span>
                          </div>
                          <p className="text-slate-500 text-[11px]">{b.address || 'Address not specified'}</p>
                          <p className="text-slate-400 text-[10px]">Phone: {b.contactPhone || 'N/A'}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* TAB 4: Catalog & Stats */}
              {activeTab === 'stats' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                      <span className="text-slate-400 block mb-1">Book Titles</span>
                      <span className="text-xl font-black text-slate-900 dark:text-white">{details.stats?.bookCount || 0}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                      <span className="text-slate-400 block mb-1">Physical Copies</span>
                      <span className="text-xl font-black text-slate-900 dark:text-white">{details.stats?.copyCount || 0}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                      <span className="text-slate-400 block mb-1">Active Loans</span>
                      <span className="text-xl font-black text-indigo-500">{details.stats?.activeLoansCount || 0}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                      <span className="text-slate-400 block mb-1">Fines Collected</span>
                      <span className="text-xl font-black text-emerald-500">₹{parseFloat(details.stats?.totalFineRevenue || 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-white/10 flex justify-end gap-2 bg-slate-50/50 dark:bg-white/[0.02]">
          <button
            type="button"
            className="btn btn-secondary text-xs rounded-xl"
            onClick={onClose}
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
