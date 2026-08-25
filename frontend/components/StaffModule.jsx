'use client';
import React, { useState } from 'react';
import { UserCog, Plus, Pencil, UserX, ShieldCheck, X, Mail } from 'lucide-react';
import { api } from '../lib/api';

const STAFF_ROLES = [
  { value: 'librarian', label: 'Librarian' },
  { value: 'assistant_librarian', label: 'Assistant Librarian' }
];

export default function StaffModule({ staff = [], refetchStaff, activeTenant, currentUserId }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [actionError, setActionError] = useState('');

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('librarian');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('librarian');
  const [editError, setEditError] = useState('');
  const [isEditSaving, setIsEditSaving] = useState(false);

  const openEditModal = (member) => {
    setEditingStaff(member);
    setEditName(member.name);
    setEditEmail(member.email);
    setEditRole(member.role);
    setEditError('');
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setSaveError('');
    setIsSaving(true);
    try {
      await api.post('/staff', { name: newName, email: newEmail, password: newPassword, role: newRole });
      await refetchStaff();
      setShowAddModal(false);
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('librarian');
    } catch (err) {
      setSaveError(err.message || 'Failed to create staff account');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateStaff = async (e) => {
    e.preventDefault();
    setEditError('');
    setIsEditSaving(true);
    try {
      await api.put(`/staff/${editingStaff.id}`, { name: editName, email: editEmail, role: editRole });
      await refetchStaff();
      setEditingStaff(null);
    } catch (err) {
      setEditError(err.message || 'Failed to update staff account');
    } finally {
      setIsEditSaving(false);
    }
  };

  const handleDeactivate = async (member) => {
    setActionError('');
    if (member.id === currentUserId) {
      setActionError('You cannot deactivate your own account.');
      return;
    }
    if (!window.confirm(`Deactivate ${member.name}? They will lose access immediately.`)) return;
    try {
      await api.del(`/staff/${member.id}`);
      await refetchStaff();
    } catch (err) {
      setActionError(err.message || 'Failed to deactivate staff account');
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Staff Directory & Roles</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage librarian accounts and assistant access for {activeTenant?.name || 'Your Library'}
          </p>
        </div>

        <button className="btn btn-primary text-xs rounded-xl" onClick={() => { setSaveError(''); setShowAddModal(true); }}>
          <Plus size={15} /> Provision Staff Account
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
          {actionError}
        </div>
      )}

      {/* Main Staff Card */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-2.5 mb-4">
          <UserCog size={20} className="text-indigo-500 shrink-0" />
          <span className="font-extrabold text-sm text-slate-900 dark:text-white">Staff Roster ({staff.length})</span>
        </div>

        <div className="overflow-x-auto min-w-0">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Staff Name</th>
                <th>Email Address</th>
                <th>Assigned Role</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {staff.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-slate-400">
                    No staff profiles created yet.
                  </td>
                </tr>
              ) : (
                staff.map((member) => (
                  <tr key={member.id}>
                    <td className="font-bold text-slate-900 dark:text-white">{member.name}</td>
                    <td className="text-xs text-slate-500 dark:text-slate-400">{member.email}</td>
                    <td>
                      <span className="badge badge-basic text-[10px]">
                        <ShieldCheck size={11} className="shrink-0" /> {member.role === 'librarian' ? 'Head Librarian' : 'Assistant Librarian'}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => openEditModal(member)} title="Edit staff">
                          <Pencil size={14} />
                        </button>
                        <button
                          className="btn btn-secondary text-xs p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                          onClick={() => handleDeactivate(member)}
                          title="Deactivate staff"
                        >
                          <UserX size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[420px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleCreateStaff}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Add Staff Member</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={() => setShowAddModal(false)}>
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
              <input type="password" className="input-field" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">System Role</label>
              <select className="input-field" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                {STAFF_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {saveError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setShowAddModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isSaving}>
                {isSaving ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Staff Modal */}
      {editingStaff && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <form className="glass-card w-[420px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleUpdateStaff}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Edit Staff Member</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={() => setEditingStaff(null)}>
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

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">System Role</label>
              <select className="input-field" value={editRole} onChange={(e) => setEditRole(e.target.value)}>
                {STAFF_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {editError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setEditingStaff(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary text-xs rounded-xl" disabled={isEditSaving}>
                {isEditSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
