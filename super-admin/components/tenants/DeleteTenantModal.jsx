'use client';
import React, { useState } from 'react';
import { Trash2, AlertTriangle, X, ShieldAlert } from 'lucide-react';
import { api } from '../../lib/api';

export default function DeleteTenantModal({
  tenant,
  isOpen,
  onClose,
  onDeleted
}) {
  const [confirmSubdomain, setConfirmSubdomain] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !tenant) return null;

  const expectedSubdomain = (tenant.subdomain || '').toLowerCase().trim();
  const isMatch = confirmSubdomain.toLowerCase().trim() === expectedSubdomain;

  const handleDelete = async (e) => {
    e.preventDefault();
    if (!isMatch) {
      setError(`Please type "${expectedSubdomain}" to confirm.`);
      return;
    }

    setIsDeleting(true);
    setError('');
    try {
      await api.delete(`/platform/tenants/${tenant.id}`);
      if (onDeleted) onDeleted(tenant);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to delete tenant workspace.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
      <form
        onSubmit={handleDelete}
        className="glass-card w-[480px] max-w-full bg-white dark:bg-[#0b1120] border border-rose-500/30 shadow-2xl p-6 rounded-2xl space-y-4"
      >
        {/* Header */}
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0 border border-rose-500/20">
              <Trash2 size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                Delete Tenant Workspace
              </h3>
              <p className="text-xs text-slate-500">
                Permanent deletion of organization cluster
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {/* Warning Callout */}
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-300 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <AlertTriangle size={14} className="shrink-0" />
            <span>Warning: This action is irreversible!</span>
          </div>
          <p className="text-[11px] leading-relaxed text-rose-700 dark:text-rose-400">
            Deleting <strong>{tenant.name}</strong> will permanently remove all associated users, book inventories, branches, loans, fines, and tenant records from the database.
          </p>
        </div>

        {/* Impact Summary */}
        <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-center text-xs">
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Users</span>
            <span className="font-extrabold text-slate-900 dark:text-white">{tenant.userCount || 0}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Books</span>
            <span className="font-extrabold text-slate-900 dark:text-white">{tenant.bookCount || 0}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-bold block">Branches</span>
            <span className="font-extrabold text-slate-900 dark:text-white">{tenant.branchCount || 0}</span>
          </div>
        </div>

        {/* Confirmation Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            Type subdomain <code className="text-rose-500 font-mono font-bold bg-rose-500/10 px-1.5 py-0.5 rounded">{expectedSubdomain}</code> to confirm:
          </label>
          <input
            type="text"
            className="input-field font-mono text-xs"
            placeholder={expectedSubdomain}
            value={confirmSubdomain}
            onChange={(e) => setConfirmSubdomain(e.target.value)}
            required
            autoFocus
          />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
            <ShieldAlert size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
          <button
            type="button"
            className="btn btn-secondary text-xs rounded-xl"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isDeleting || !isMatch}
            className="btn bg-rose-600 hover:bg-rose-500 text-white text-xs rounded-xl px-4 py-2 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-rose-600/30 transition"
          >
            <Trash2 size={14} />
            {isDeleting ? 'Deleting Tenant...' : 'Delete Tenant Permanently'}
          </button>
        </div>
      </form>
    </div>
  );
}
