'use client';
import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  QrCode, 
  Wallet,
  Pencil,
  UserX,
  CreditCard,
  X,
  Mail,
  UserCheck
} from 'lucide-react';
import { api } from '../lib/api';

export default function MembersModule({ members = [], refetchMembers, activeTenant }) {
  const [selectedMember, setSelectedMember] = useState(null);
  const [showWalletModal, setShowWalletModal] = useState(null);
  const [depositAmount, setDepositAmount] = useState('20.00');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editError, setEditError] = useState('');
  const [isEditSaving, setIsEditSaving] = useState(false);

  const [deactivateError, setDeactivateError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const tenantMembers = members;

  const openEditModal = (member) => {
    setEditingMember(member);
    setEditName(member.name);
    setEditEmail(member.email);
    setEditError('');
  };

  const handleUpdateMember = async (e) => {
    e.preventDefault();
    setEditError('');
    setIsEditSaving(true);
    try {
      await api.put(`/members/${editingMember.id}`, {
        name: editName,
        email: editEmail
      });
      await refetchMembers();
      setEditingMember(null);
    } catch (err) {
      setEditError(err.message || 'Failed to update member');
    } finally {
      setIsEditSaving(false);
    }
  };

  const handleDeactivateMember = async (member) => {
    setDeactivateError('');
    if (!window.confirm(`Deactivate ${member.name}? They will no longer be able to log in.`)) {
      return;
    }
    try {
      await api.del(`/members/${member.id}`);
      await refetchMembers();
    } catch (err) {
      setDeactivateError(err.message || 'Failed to deactivate member');
    }
  };

  const handleDepositWallet = async (e) => {
    e.preventDefault();
    if (!showWalletModal) return;
    setSaveError('');
    setIsSaving(true);
    try {
      await api.post(`/members/${showWalletModal.id}/wallet`, { amount: parseFloat(depositAmount) });
      await refetchMembers();
      setShowWalletModal(null);
    } catch (err) {
      setSaveError(err.message || 'Failed to deposit funds');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRegisterMember = async (e) => {
    e.preventDefault();
    setSaveError('');
    setIsSaving(true);
    try {
      const expiry = new Date();
      expiry.setFullYear(expiry.getFullYear() + 1);

      await api.post('/members', {
        name: newName,
        email: newEmail,
        password: newPassword,
        expiryDate: expiry.toISOString().split('T')[0]
      });
      await refetchMembers();
      setShowRegisterModal(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
    } catch (err) {
      setSaveError(err.message || 'Failed to register member');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Member Directory</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Membership plans, digital QR passes, wallet balances & borrowing limits
          </p>
        </div>

        <button className="btn btn-primary text-xs rounded-xl" onClick={() => setShowRegisterModal(true)}>
          <Plus size={15} /> Register New Member
        </button>
      </div>

      {deactivateError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
          {deactivateError}
        </div>
      )}

      {/* Member Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tenantMembers.length === 0 ? (
          <div className="col-span-full glass-card p-12 text-center text-xs text-slate-400">
            No active member profiles in database.
          </div>
        ) : (
          tenantMembers.map((member) => (
            <div key={member.id} className="glass-card p-6 flex flex-col justify-between hover:border-indigo-500/40 transition-all duration-200">
              <div>
                <div className="flex justify-between items-start mb-4 gap-2">
                  <div className="min-w-0">
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug truncate">{member.name}</h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                      <Mail size={12} className="shrink-0" /> <span className="truncate">{member.email}</span>
                    </span>
                  </div>
                  <span className="badge badge-basic text-[10px] shrink-0">
                    {member.membershipPlan || 'Standard'}
                  </span>
                </div>

                <div className="bg-slate-50 dark:bg-[#0b1120]/80 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs space-y-2 mb-5">
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                    <span>Borrow Limit:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {member.currentBorrowed || 0} / {member.allowedBooks ?? '—'} Books
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                    <span>Membership Expiry:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {member.expiryDate ? new Date(member.expiryDate).toLocaleDateString() : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-slate-200 dark:border-white/5">
                    <span>Wallet Balance:</span>
                    <span className="font-mono font-extrabold text-indigo-600 dark:text-cyan-400 text-sm">
                      ${parseFloat(member.walletBalance || 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                <button
                  className="btn btn-secondary flex-1 min-w-[70px] text-xs py-2 justify-center rounded-xl"
                  onClick={() => setSelectedMember(member)}
                >
                  <QrCode size={14} /> Pass
                </button>
                <button
                  className="btn btn-emerald text-xs py-2 px-3 rounded-xl"
                  onClick={() => { setSaveError(''); setShowWalletModal(member); }}
                >
                  <Wallet size={14} /> Top Up
                </button>
                <button
                  className="btn btn-secondary text-xs p-2 rounded-xl"
                  onClick={() => openEditModal(member)}
                  title="Edit member"
                >
                  <Pencil size={14} />
                </button>
                <button
                  className="btn btn-secondary text-xs p-2 rounded-xl text-rose-500 hover:bg-rose-500/10"
                  onClick={() => handleDeactivateMember(member)}
                  title="Deactivate member"
                >
                  <UserX size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* QR Pass Modal */}
      {selectedMember && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="glass-card w-[380px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl text-center space-y-4">
            <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-900 rounded-2xl p-6 border border-indigo-400/30 text-white shadow-xl">
              <div className="text-[10px] uppercase font-mono font-bold tracking-widest text-cyan-300">
                {activeTenant?.name || 'AI Library OS'}
              </div>
              <div className="text-xl font-extrabold mt-2 leading-tight">{selectedMember.name}</div>
              <div className="text-xs text-indigo-200 mt-0.5">{selectedMember.membershipPlan || 'Standard Reader Pass'}</div>

              <div className="bg-white p-3 rounded-2xl w-[150px] h-[150px] mx-auto my-4 flex items-center justify-center shadow-lg">
                <QrCode size={120} className="text-slate-950" />
              </div>
              <code className="text-xs font-mono tracking-widest bg-black/30 px-3 py-1 rounded-full border border-white/20">
                {selectedMember.qrCodeId || 'MEM-883921'}
              </code>
            </div>

            <button className="btn btn-secondary w-full justify-center text-xs py-2.5 rounded-xl" onClick={() => setSelectedMember(null)}>
              Close Digital Pass
            </button>
          </div>
        </div>
      )}

      {/* Top Up Wallet Modal */}
      {showWalletModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[400px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleDepositWallet}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Top Up Wallet</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => setShowWalletModal(null)}>
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Credit deposit for <strong className="text-slate-900 dark:text-white">{showWalletModal.name}</strong>
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Deposit Amount ($)</label>
              <input type="number" step="5.00" className="input-field" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} required />
            </div>

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {saveError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setShowWalletModal(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-emerald text-xs rounded-xl" disabled={isSaving}>
                {isSaving ? 'Processing...' : 'Deposit Credit'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Member Modal */}
      {editingMember && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[420px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleUpdateMember}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Edit Member Profile</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => setEditingMember(null)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
              <input className="input-field" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
              <input type="email" className="input-field" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} required />
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {editError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setEditingMember(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isEditSaving}>
                {isEditSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Register Member Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[420px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleRegisterMember}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Register New Member</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => setShowRegisterModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
              <input className="input-field" value={newName} onChange={(e) => setNewName(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
              <input type="email" className="input-field" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Initial Password</label>
              <input type="password" className="input-field" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={6} />
            </div>

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {saveError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setShowRegisterModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isSaving}>
                {isSaving ? 'Registering...' : 'Create Member Account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
