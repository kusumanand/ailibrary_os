'use client';
import React, { useState } from 'react';
import { GitBranch, Plus, Pencil, XCircle, MapPin, Phone, Building2, X } from 'lucide-react';
import { api } from '../lib/api';

export default function BranchesModule({ branches = [], refetchBranches, activeTenant }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [actionError, setActionError] = useState('');

  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editError, setEditError] = useState('');
  const [isEditSaving, setIsEditSaving] = useState(false);

  const maxBranches = activeTenant?.tier === 'basic' ? 1 : activeTenant?.tier === 'standard' ? 5 : 'Unlimited';

  const openEditModal = (branch) => {
    setEditingBranch(branch);
    setEditName(branch.name);
    setEditCode(branch.code);
    setEditAddress(branch.address || '');
    setEditPhone(branch.contactPhone || '');
    setEditError('');
  };

  const handleCreateBranch = async (e) => {
    e.preventDefault();
    setSaveError('');
    setIsSaving(true);
    try {
      await api.post('/branches', { name: newName, code: newCode, address: newAddress, contactPhone: newPhone });
      await refetchBranches();
      setShowAddModal(false);
      setNewName('');
      setNewCode('');
      setNewAddress('');
      setNewPhone('');
    } catch (err) {
      setSaveError(err.message || 'Failed to create branch');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateBranch = async (e) => {
    e.preventDefault();
    setEditError('');
    setIsEditSaving(true);
    try {
      await api.put(`/branches/${editingBranch.id}`, { name: editName, code: editCode, address: editAddress, contactPhone: editPhone });
      await refetchBranches();
      setEditingBranch(null);
    } catch (err) {
      setEditError(err.message || 'Failed to update branch');
    } finally {
      setIsEditSaving(false);
    }
  };

  const handleDeactivate = async (branch) => {
    setActionError('');
    if (!window.confirm(`Deactivate branch "${branch.name}"? Staff and inventory must be reassigned first.`)) return;
    try {
      await api.del(`/branches/${branch.id}`);
      await refetchBranches();
    } catch (err) {
      setActionError(err.message || 'Failed to deactivate branch');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Multi-Branch Network</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {activeTenant?.subdomain || 'tenant'} · {branches.length} of {maxBranches} branches configured
          </p>
        </div>

        <button
          className="btn btn-primary text-xs rounded-xl"
          onClick={() => { setSaveError(''); setShowAddModal(true); }}
          disabled={typeof maxBranches === 'number' && branches.length >= maxBranches}
        >
          <Plus size={15} /> Add New Branch
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
          {actionError}
        </div>
      )}

      {/* Grid of Branch Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {branches.length === 0 ? (
          <div className="col-span-full glass-card p-12 text-center text-xs text-slate-400">
            No branch locations configured for this tenant.
          </div>
        ) : (
          branches.map((branch) => (
            <div key={branch.id} className="glass-card p-6 flex flex-col justify-between hover:border-indigo-500/40 transition-all duration-200">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
                      <GitBranch size={18} />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug">{branch.name}</h3>
                      <span className="font-mono text-[10px] text-slate-400">{branch.code}</span>
                    </div>
                  </div>
                  <span className="badge badge-basic text-[10px]">Active</span>
                </div>

                <div className="space-y-2 mt-4 text-xs text-slate-600 dark:text-slate-400">
                  {branch.address && (
                    <div className="flex items-start gap-2">
                      <MapPin size={14} className="mt-0.5 shrink-0 text-slate-400" />
                      <span className="leading-tight">{branch.address}</span>
                    </div>
                  )}
                  {branch.contactPhone && (
                    <div className="flex items-center gap-2">
                      <Phone size={14} className="shrink-0 text-slate-400" />
                      <span>{branch.contactPhone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-slate-200 dark:border-white/10 mt-5">
                <button className="btn btn-secondary text-xs flex-1 rounded-xl py-2" onClick={() => openEditModal(branch)}>
                  <Pencil size={14} /> Edit Branch
                </button>
                <button className="btn btn-secondary text-xs rounded-xl py-2 text-rose-500 hover:bg-rose-500/10" onClick={() => handleDeactivate(branch)}>
                  <XCircle size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Branch Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form className="glass-card w-[420px] max-w-full p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleCreateBranch}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Add New Branch</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => setShowAddModal(false)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Branch Name</label>
              <input className="input-field" value={newName} onChange={(e) => setNewName(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Branch Code</label>
              <input className="input-field font-mono" value={newCode} onChange={(e) => setNewCode(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Physical Address</label>
              <input className="input-field" value={newAddress} onChange={(e) => setNewAddress(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Contact Phone</label>
              <input className="input-field" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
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
                {isSaving ? 'Creating...' : 'Create Branch'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Branch Modal */}
      {editingBranch && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <form className="glass-card w-[420px] max-w-full p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4" onSubmit={handleUpdateBranch}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Edit Branch</h3>
              <button type="button" className="btn btn-secondary text-xs p-1.5 rounded-lg" onClick={() => setEditingBranch(null)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Branch Name</label>
              <input className="input-field" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Branch Code</label>
              <input className="input-field font-mono" value={editCode} onChange={(e) => setEditCode(e.target.value)} required />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Physical Address</label>
              <input className="input-field" value={editAddress} onChange={(e) => setEditAddress(e.target.value)} />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Contact Phone</label>
              <input className="input-field" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {editError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn btn-secondary text-xs rounded-xl" onClick={() => setEditingBranch(null)}>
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
