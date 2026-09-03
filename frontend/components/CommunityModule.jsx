'use client';
import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Star,
  Send,
  HelpCircle,
  BookOpen,
  CheckCircle,
  Clock,
  User,
  Sparkles,
  ShieldCheck,
  Search
} from 'lucide-react';
import { api } from '../lib/api';

export default function CommunityModule({ books = [], user }) {
  const [activeTab, setActiveTab] = useState('inquiries'); // 'inquiries' | 'reviews'
  const [inquiries, setInquiries] = useState([]);
  const [newSubject, setNewSubject] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [isSubmittingInquiry, setIsSubmittingInquiry] = useState(false);

  // Reviews state
  const [selectedBookId, setSelectedBookId] = useState(books[0]?.id || '');
  const [reviewsData, setReviewsData] = useState({ reviews: [], stats: {} });
  const [newRating, setNewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  // Staff response state
  const isStaff = ['tenant_admin', 'librarian', 'assistant_librarian', 'super_admin'].includes((user?.role || '').toLowerCase());
  const [respondingInquiryId, setRespondingInquiryId] = useState(null);
  const [responseText, setResponseText] = useState('');

  const fetchInquiries = async () => {
    try {
      const data = await api.get('/community/ask-librarian');
      setInquiries(data.inquiries || []);
    } catch (err) {
      console.error('Failed to fetch inquiries:', err);
    }
  };

  const fetchReviews = async (bookId) => {
    if (!bookId) return;
    try {
      const data = await api.get(`/community/reviews/${bookId}`);
      setReviewsData(data);
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  useEffect(() => {
    if (selectedBookId) fetchReviews(selectedBookId);
  }, [selectedBookId]);

  const handleCreateInquiry = async (e) => {
    e.preventDefault();
    if (!newSubject.trim() || !newMessage.trim() || isSubmittingInquiry) return;

    setIsSubmittingInquiry(true);
    try {
      await api.post('/community/ask-librarian', { subject: newSubject, message: newMessage });
      setNewSubject('');
      setNewMessage('');
      await fetchInquiries();
    } catch (err) {
      console.error('Submit inquiry error:', err);
    } finally {
      setIsSubmittingInquiry(false);
    }
  };

  const handleStaffRespond = async (inquiryId) => {
    if (!responseText.trim()) return;
    try {
      await api.put(`/community/ask-librarian/${inquiryId}/respond`, { response: responseText, status: 'resolved' });
      setRespondingInquiryId(null);
      setResponseText('');
      await fetchInquiries();
    } catch (err) {
      console.error('Staff respond error:', err);
    }
  };

  const handleCreateReview = async (e) => {
    e.preventDefault();
    if (!selectedBookId || !newReviewText.trim() || isSubmittingReview) return;

    setIsSubmittingReview(true);
    try {
      await api.post('/community/reviews', {
        bookId: selectedBookId,
        rating: newRating,
        reviewText: newReviewText
      });
      setNewReviewText('');
      await fetchReviews(selectedBookId);
    } catch (err) {
      console.error('Submit review error:', err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-[#26304a] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-500/20">
              <MessageSquare size={20} />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Community & Ask-a-Librarian Hub
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Direct librarian inquiry tickets, academic resource reviews & community discussions
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#111a30] border border-slate-200 dark:border-[#26304a]">
          <button
            onClick={() => setActiveTab('inquiries')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
              activeTab === 'inquiries'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <HelpCircle size={14} /> Ask-a-Librarian ({inquiries.length})
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center gap-1.5 ${
              activeTab === 'reviews'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Star size={14} /> Resource Reviews
          </button>
        </div>
      </div>

      {activeTab === 'inquiries' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Ticket Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30]">
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <HelpCircle size={18} className="text-purple-600 dark:text-purple-400" /> Submit New Inquiry Ticket
              </h2>

              <form onSubmit={handleCreateInquiry} className="space-y-4">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Subject / Topic
                  </label>
                  <input
                    type="text"
                    className="input-field text-xs rounded-xl py-2.5"
                    placeholder="e.g. Research assistance for thesis bibliography"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Detailed Message
                  </label>
                  <textarea
                    rows={4}
                    className="input-field text-xs rounded-xl p-3"
                    placeholder="Describe your question, required materials, or catalog research query..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingInquiry}
                  className="w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Send size={14} /> {isSubmittingInquiry ? 'Submitting Ticket...' : 'Dispatch Ticket to Librarian'}
                </button>
              </form>
            </div>
          </div>

          {/* Ticket Queue Column */}
          <div className="lg:col-span-7 space-y-4">
            <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] space-y-4">
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white pb-3 border-b border-slate-100 dark:border-white/5 flex items-center gap-2">
                <Clock size={16} className="text-purple-600 dark:text-purple-400" /> Active Support Tickets Queue
              </h2>

              {inquiries.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400 font-medium">
                  No inquiry tickets submitted yet. Use the form on the left to ask a librarian a question.
                </div>
              ) : (
                <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                  {inquiries.map((iq) => (
                    <div key={iq.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-[#0d1326] border border-slate-200 dark:border-white/5 space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <strong className="text-slate-900 dark:text-white text-xs font-extrabold">{iq.subject}</strong>
                          {iq.memberName && (
                            <span className="text-[10px] text-slate-400 block mt-0.5">By: {iq.memberName} ({iq.memberEmail})</span>
                          )}
                        </div>
                        <span className={`badge ${iq.status === 'resolved' ? 'badge-basic' : 'badge-warning'} text-[10px]`}>
                          {iq.status}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-[#111a30] p-3 rounded-xl border border-slate-200/60 dark:border-white/5">
                        {iq.message}
                      </p>

                      {iq.response && (
                        <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs space-y-1">
                          <span className="font-bold text-purple-600 dark:text-purple-400 text-[10px] uppercase">Librarian Response:</span>
                          <p className="text-slate-800 dark:text-slate-200 text-[11px] leading-relaxed">{iq.response}</p>
                        </div>
                      )}

                      {isStaff && iq.status !== 'resolved' && (
                        <div className="pt-2">
                          {respondingInquiryId === iq.id ? (
                            <div className="space-y-2">
                              <textarea
                                rows={2}
                                className="input-field text-xs rounded-xl p-2"
                                placeholder="Type librarian answer..."
                                value={responseText}
                                onChange={(e) => setResponseText(e.target.value)}
                              />
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => setRespondingInquiryId(null)}
                                  className="px-3 py-1 rounded-lg text-xs font-bold text-slate-500 hover:text-slate-900"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => handleStaffRespond(iq.id)}
                                  className="px-3 py-1 rounded-lg bg-purple-600 text-white text-xs font-bold"
                                >
                                  Submit Answer
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => { setRespondingInquiryId(iq.id); setResponseText(''); }}
                              className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                            >
                              + Answer Ticket
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Resource Reviews Tab */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] space-y-4">
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen size={18} className="text-purple-600 dark:text-purple-400" /> Select Catalog Item
              </h2>

              <select
                className="input-field text-xs rounded-xl py-2.5"
                value={selectedBookId}
                onChange={(e) => setSelectedBookId(e.target.value)}
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.author})
                  </option>
                ))}
              </select>

              <form onSubmit={handleCreateReview} className="space-y-3 pt-2 border-t border-slate-100 dark:border-white/5">
                <h3 className="font-bold text-xs text-slate-900 dark:text-white">Write Member Review</h3>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Rating</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setNewRating(star)}
                        className="cursor-pointer"
                      >
                        <Star
                          size={20}
                          className={star <= newRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300 dark:text-slate-600'}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">Review Comments</label>
                  <textarea
                    rows={3}
                    className="input-field text-xs rounded-xl p-2.5"
                    placeholder="Share your thoughts on this academic resource..."
                    value={newReviewText}
                    onChange={(e) => setNewReviewText(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingReview}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md cursor-pointer"
                >
                  {isSubmittingReview ? 'Posting...' : 'Post Review'}
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="glass-card p-6 border-slate-200 dark:border-[#26304a] bg-white dark:bg-[#111a30] space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <h2 className="font-extrabold text-sm text-slate-900 dark:text-white">Member Reviews & Ratings</h2>
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-500">
                  <Star size={16} className="fill-amber-400" />
                  {reviewsData.stats?.avgRating || '0.0'} / 5.0 ({reviewsData.stats?.totalReviews || 0} reviews)
                </div>
              </div>

              {reviewsData.reviews?.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No member reviews posted for this resource yet. Be the first to leave a review!
                </div>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {reviewsData.reviews?.map((rv) => (
                    <div key={rv.id} className="p-4 rounded-xl bg-slate-50 dark:bg-[#0d1326] border border-slate-200 dark:border-white/5 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">{rv.userName}</span>
                        <div className="flex items-center gap-0.5">
                          {[...Array(rv.rating)].map((_, i) => (
                            <Star key={i} size={12} className="text-amber-400 fill-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{rv.reviewText}</p>
                      <span className="text-[10px] text-slate-400 block pt-1">{new Date(rv.createdAt).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
