'use client';
import React, { useState } from 'react';
import {
  Sparkles,
  Calendar,
  Clock,
  MapPin,
  Users,
  Building2,
  Plus,
  Edit2,
  Trash2,
  Search,
  Filter,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

/**
 * GuestEventsTable
 * Single Responsibility: Displays scheduled events and workshops, with actions to add, edit, and cancel events.
 */
export default function GuestEventsTable({
  events = [],
  isAssistant,
  isAdmin,
  isLibrarian,
  onOpenAddModal,
  onOpenEditModal,
  onDeleteEvent
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const filteredEvents = events.filter((ev) => {
    if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
    if (typeFilter !== 'all' && ev.event_type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (ev.title || '').toLowerCase().includes(q);
      const matchDesc = (ev.description || '').toLowerCase().includes(q);
      const matchLoc = (ev.location || '').toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchLoc) return false;
    }
    return true;
  });

  const formatEventDate = (dateStr) => {
    if (!dateStr) return 'TBD';
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-5 space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="text-purple-500" size={20} />
            <div>
              <h3 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Guest Event Registrations & Workshops
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Plan, organize, and manage interactive sessions open to guests, researchers, and public visitors
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="badge badge-purple text-[10px]">{events.length} events</span>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="px-3.5 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer"
            >
              <Plus size={14} /> + Schedule Event
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={13} />
            <input
              type="text"
              placeholder="Search events by title, description, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-8 text-xs w-full"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input-field text-xs font-semibold py-1.5"
            >
              <option value="all">All Types</option>
              <option value="workshop">Workshops</option>
              <option value="seminar">Seminars</option>
              <option value="book_fair">Book Fairs</option>
              <option value="reading_session">Reading Sessions</option>
              <option value="community">Community</option>
              <option value="exhibition">Exhibitions</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field text-xs font-semibold py-1.5"
            >
              <option value="all">All Statuses</option>
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Event Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {filteredEvents.length === 0 ? (
            <div className="col-span-full py-12 text-center text-slate-400 text-xs space-y-2">
              <Sparkles className="mx-auto text-slate-300 dark:text-slate-600" size={32} />
              <p>No events found matching your criteria.</p>
              <button
                type="button"
                onClick={onOpenAddModal}
                className="btn btn-secondary text-xs rounded-xl inline-flex items-center gap-1 mt-1"
              >
                <Plus size={13} /> Schedule New Event
              </button>
            </div>
          ) : (
            filteredEvents.map((ev) => {
              const cap = ev.capacity || 50;
              const reg = ev.registered_count || 0;
              const pct = Math.min(100, Math.round((reg / cap) * 100));
              const isUpcoming = ev.status === 'upcoming';
              const isOngoing = ev.status === 'ongoing';
              const isCancelled = ev.status === 'cancelled';

              return (
                <div
                  key={ev.id}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 space-y-3.5 text-xs transition duration-200 hover:border-purple-500/40 hover:shadow-md flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    {/* Top Row: Title + Badges */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-sm tracking-tight leading-snug">
                          {ev.title}
                        </h4>
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          <span className="badge badge-purple text-[10px] capitalize font-extrabold">
                            {(ev.event_type || 'workshop').replace('_', ' ')}
                          </span>
                          <span
                            className={`badge text-[10px] font-bold ${
                              isOngoing
                                ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                : isUpcoming
                                ? 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30'
                                : isCancelled
                                ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {ev.status}
                          </span>
                          {ev.is_public && (
                            <span className="badge badge-standard text-[10px]">Open to Public</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {ev.description || 'No description provided.'}
                    </p>

                    {/* Event Meta Details */}
                    <div className="space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-white/5">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={13} className="text-purple-500 shrink-0" />
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {formatEventDate(ev.start_time)}
                          {ev.end_time && ` — ${new Date(ev.end_time).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`}
                        </span>
                      </div>

                      {ev.location && (
                        <div className="flex items-center gap-1.5">
                          <MapPin size={13} className="text-cyan-500 shrink-0" />
                          <span>{ev.location}</span>
                        </div>
                      )}

                      {ev.branch_name && (
                        <div className="flex items-center gap-1.5">
                          <Building2 size={13} className="text-amber-500 shrink-0" />
                          <span>Branch: {ev.branch_name}</span>
                        </div>
                      )}

                      {/* Capacity Meter */}
                      <div className="pt-1.5 space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="flex items-center gap-1 font-bold text-slate-700 dark:text-slate-300">
                            <Users size={11} /> Capacity & Registrations:
                          </span>
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {reg} / {cap} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-purple-600 h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/60 dark:border-white/5">
                    <button
                      type="button"
                      onClick={() => onOpenEditModal(ev)}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Edit2 size={12} /> Edit Event
                    </button>

                    {onDeleteEvent && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete event "${ev.title}"?`)) {
                            onDeleteEvent(ev.id);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Trash2 size={12} /> Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
