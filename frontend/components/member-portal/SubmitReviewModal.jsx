'use client';
import React from 'react';
import { Star, X } from 'lucide-react';

/**
 * SubmitReviewModal Component
 * Single Responsibility: Modal form for submitting star ratings and member book reviews.
 */
export default function SubmitReviewModal({
  showReviewModal,
  onClose,
  reviewForm,
  setReviewForm,
  onSubmit
}) {
  if (!showReviewModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#111a30] rounded-2xl shadow-2xl border border-slate-200 dark:border-[#1e293b] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Review & Rate Title</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="submit-review-form" autoComplete="off" onSubmit={onSubmit} className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4 text-xs">
          <p className="font-bold text-slate-800 dark:text-slate-200">{showReviewModal.title}</p>

          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Your Rating (1 to 5 Stars)</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                  className="p-1 text-amber-400 hover:scale-110 transition"
                >
                  <Star
                    size={22}
                    className={star <= reviewForm.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'}
                  />
                </button>
              ))}
              <span className="font-bold text-slate-700 dark:text-slate-300 ml-2">
                {reviewForm.rating} / 5 Stars
              </span>
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Review Headline</label>
            <input
              type="text"
              placeholder="e.g. Masterpiece on modern software architecture"
              value={reviewForm.reviewTitle}
              onChange={(e) => setReviewForm({ ...reviewForm, reviewTitle: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">Detailed Review Comments</label>
            <textarea
              rows={3}
              placeholder="What did you learn or enjoy most about this book?"
              value={reviewForm.reviewText}
              onChange={(e) => setReviewForm({ ...reviewForm, reviewText: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329] text-slate-900 dark:text-white"
            />
          </div>
        </form>

        {/* Fixed Footer */}
        <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#0b1329]/60 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="submit-review-form"
            className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white transition shadow-md"
          >
            Publish Review
          </button>
        </div>
      </div>
    </div>
  );
}
