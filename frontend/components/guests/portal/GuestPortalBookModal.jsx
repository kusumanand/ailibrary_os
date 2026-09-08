import React from 'react';
import { X, BookOpen } from 'lucide-react';

/**
 * GuestPortalBookModal
 * Single Responsibility: Modal dialog displaying book catalog details, copy availability, and reservation redirect.
 */
export default function GuestPortalBookModal({ selectedBook, onClose, onNavigateLogin }) {
  if (!selectedBook) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#0f172a] rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-white/10 shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Book Information</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-xl bg-slate-100 dark:bg-white/5 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-6">
          <div className="flex gap-4 items-start">
            <div className="w-16 h-20 bg-indigo-500/10 text-indigo-500 rounded-2xl flex items-center justify-center shrink-0">
              <BookOpen size={30} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold leading-snug">{selectedBook.title}</h2>
              <p className="text-xs text-slate-400 font-semibold mt-1">by {selectedBook.author}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                <span className="badge badge-basic">{selectedBook.category || 'General'}</span>
                <span className="font-mono text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded">
                  ISBN: {selectedBook.isbn}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <h4 className="font-bold text-slate-500">Description</h4>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedBook.description || 'No extended description available for this public title.'}
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <h4 className="font-bold text-slate-500">Branch Copies Availability</h4>
            {selectedBook.branchCopies?.length === 0 ? (
              <p className="text-slate-400">No physical copies currently registered.</p>
            ) : (
              <div className="space-y-1.5">
                {selectedBook.branchCopies?.map((cp, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 text-xs"
                  >
                    <span>{cp.branchName}</span>
                    <span className={`badge ${cp.status === 'available' ? 'badge-basic' : 'badge-warning'}`}>
                      {cp.status} ({cp.count})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#070d19]/60 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-400">Log in to place a hold or reserve</span>
          <button
            onClick={onNavigateLogin}
            className="btn btn-primary px-4 py-2 rounded-xl text-xs font-bold"
          >
            Sign In to Reserve
          </button>
        </div>
      </div>
    </div>
  );
}
