'use client';
import React, { useState } from 'react';
import { MessageSquare, Send, Plus, Filter, Search, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

/**
 * GuestEnquiriesTable
 * Single Responsibility: Renders guest enquiries list, handles staff responses, and enables new enquiry creation.
 */
export default function GuestEnquiriesTable({
  enquiries = [],
  isAssistant,
  replyingEnquiryId,
  setReplyingEnquiryId,
  enquiryReplyText,
  setEnquiryReplyText,
  onResolveEnquiry,
  onOpenAddModal
}) {
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEnquiries = enquiries.filter((e) => {
    if (filterCategory !== 'all' && e.category !== filterCategory) return false;
    if (filterStatus !== 'all' && e.status !== filterStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchSubject = (e.subject || '').toLowerCase().includes(q);
      const matchMsg = (e.message || '').toLowerCase().includes(q);
      const matchName = (e.guest_name || '').toLowerCase().includes(q);
      const matchEmail = (e.guest_email || '').toLowerCase().includes(q);
      if (!matchSubject && !matchMsg && !matchName && !matchEmail) return false;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="text-cyan-500" size={18} />
            <div>
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                {isAssistant ? 'Assigned Guest Enquiries' : 'Guest Enquiries & Multi-Channel Communications'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Manage visitor questions, reading requests, and multi-channel staff correspondence
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="badge badge-purple text-[10px]">{enquiries.length} enquiries</span>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
            >
              <Plus size={14} /> + New Enquiry
            </button>
          </div>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
            <input
              type="text"
              placeholder="Search enquiries by subject, visitor name, email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-8 text-xs w-full"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="input-field text-xs font-semibold py-1.5"
            >
              <option value="all">All Categories</option>
              <option value="general">General</option>
              <option value="membership">Membership</option>
              <option value="book_request">Book Request</option>
              <option value="facilities">Facilities</option>
              <option value="research_access">Research</option>
              <option value="event_inquiry">Events</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="input-field text-xs font-semibold py-1.5"
            >
              <option value="all">All Status</option>
              <option value="new">New</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>
        </div>

        {/* List of Enquiries */}
        <div className="space-y-3 pt-2">
          {filteredEnquiries.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs space-y-2">
              <MessageSquare className="mx-auto text-slate-300 dark:text-slate-600" size={28} />
              <p>No enquiries found matching your search.</p>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="btn btn-secondary text-xs rounded-xl inline-flex items-center gap-1 mt-1"
              >
                <Plus size={13} /> Create First Enquiry
              </button>
            </div>
          ) : (
            filteredEnquiries.map((e) => {
              const isResolved = e.status === 'resolved' || e.status === 'closed';
              return (
                <div
                  key={e.id}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-2.5 text-xs transition hover:border-cyan-500/30"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-white text-sm">{e.subject}</span>
                      <span className="badge badge-standard text-[10px] capitalize font-bold">
                        {e.category ? e.category.replace('_', ' ') : 'General'}
                      </span>
                      <span
                        className={`badge text-[10px] font-bold ${
                          isResolved ? 'badge-success' : 'badge-warning'
                        }`}
                      >
                        {e.status}
                      </span>
                      {e.priority && (
                        <span
                          className={`badge text-[10px] font-bold ${
                            e.priority === 'urgent'
                              ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                              : e.priority === 'high'
                              ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {e.priority} priority
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock size={11} /> {new Date(e.created_at).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{e.message}</p>

                  <div className="flex items-center gap-4 text-[10px] text-slate-400 flex-wrap pt-1 border-t border-slate-200/50 dark:border-white/5">
                    <span>
                      <strong className="text-slate-600 dark:text-slate-300">From:</strong> {e.guest_name || 'Walk-in Guest'}
                    </span>
                    {e.guest_email && (
                      <span>
                        <strong className="text-slate-600 dark:text-slate-300">Email:</strong> {e.guest_email}
                      </span>
                    )}
                    {e.guest_phone && (
                      <span>
                        <strong className="text-slate-600 dark:text-slate-300">Phone:</strong> {e.guest_phone}
                      </span>
                    )}
                  </div>

                  {e.response && (
                    <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-950 dark:text-purple-200">
                      <div className="flex items-center gap-1.5 font-bold text-[10px] text-purple-700 dark:text-purple-400 mb-1">
                        <CheckCircle2 size={12} /> Staff Resolution / Response:
                      </div>
                      <p className="text-xs leading-relaxed">{e.response}</p>
                    </div>
                  )}

                  {!isResolved && (
                    <div className="pt-2">
                      {replyingEnquiryId === e.id ? (
                        <div className="space-y-2 animate-in fade-in duration-200">
                          <textarea
                            rows={2}
                            value={enquiryReplyText}
                            onChange={(ev) => setEnquiryReplyText(ev.target.value)}
                            placeholder="Type resolution notes or response details to send back to the visitor..."
                            className="input-field text-xs w-full"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onResolveEnquiry(e.id)}
                              className="btn btn-primary text-xs rounded-xl flex items-center gap-1"
                            >
                              <Send size={12} /> Send Response & Resolve
                            </button>
                            <button
                              type="button"
                              onClick={() => setReplyingEnquiryId(null)}
                              className="btn btn-secondary text-xs rounded-xl"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingEnquiryId(e.id);
                            setEnquiryReplyText('');
                          }}
                          className="btn btn-secondary text-xs rounded-xl flex items-center gap-1.5"
                        >
                          <MessageSquare size={13} /> Respond & Resolve
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
