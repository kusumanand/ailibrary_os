import React from 'react';
import { AlertTriangle, Power, CheckCircle2 } from 'lucide-react';
import Modal from '../ui/Modal';

export default function UserStatusModal({
  isOpen,
  onClose,
  user,
  onConfirm,
  isSubmitting,
}) {
  if (!user) return null;

  const isSuspending = user.isActive;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isSuspending ? 'Suspend Platform User' : 'Activate Platform User'}
      description={`Are you sure you want to ${isSuspending ? 'suspend' : 'activate'} this user account across the platform?`}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 pt-2">
        <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
          <p className="text-sm font-semibold text-white">{user.name}</p>
          <p className="text-xs text-slate-400">{user.email}</p>
          <div className="flex items-center gap-2 pt-2">
            <span className="text-[11px] font-mono uppercase bg-slate-800 text-indigo-300 px-2 py-0.5 rounded">
              {user.role}
            </span>
            <span className="text-[11px] text-slate-500">
              Tenant: {user.subdomain || 'Platform'}
            </span>
          </div>
        </div>

        {isSuspending ? (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Suspending will immediately revoke all JWT tokens and login access.</span>
          </div>
        ) : (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Activating will restore standard platform authentication and tenant access.</span>
          </div>
        )}

        <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white rounded-xl hover:bg-slate-800/80 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(user.id, !user.isActive)}
            disabled={isSubmitting}
            className={`flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white rounded-xl shadow-lg transition-all ${
              isSuspending
                ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/30'
                : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/30'
            }`}
          >
            {isSubmitting ? (
              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : isSuspending ? (
              <Power className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            {isSuspending ? 'Confirm Suspension' : 'Confirm Activation'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
