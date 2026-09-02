import React from 'react';
import { Calendar, Clock, MapPin, Megaphone, AlertCircle } from 'lucide-react';

/**
 * GuestPortalEvents
 * Single Responsibility: Public notices, workshops, seminars, and event programs for visitors.
 */
export default function GuestPortalEvents({ events = [], announcements = [] }) {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <Calendar className="text-cyan-500" size={24} /> Events, Workshops & Announcements
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Stay updated with community seminars, reading clubs, and official library schedule notices.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Events Column */}
        <div className="space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2 text-indigo-400">
            <Calendar size={18} /> Upcoming Workshops & Programs
          </h2>
          {events.length === 0 ? (
            <p className="text-xs text-slate-500 glass-card p-6 rounded-2xl">No upcoming public events scheduled.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="glass-card p-6 rounded-2xl border border-slate-200 dark:border-white/10 space-y-3">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 px-2.5 py-1 rounded-md">
                    {ev.category}
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-400 flex items-center gap-1">
                    <Clock size={12} /> {ev.eventTime}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ev.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ev.description}</p>
                <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex flex-wrap items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1"><MapPin size={13} /> {ev.location}</span>
                  <span className="font-semibold text-slate-400">Organized by {ev.organizer}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Announcements Column */}
        <div className="space-y-4">
          <h2 className="text-base font-bold flex items-center gap-2 text-amber-400">
            <Megaphone size={18} /> Public Notice Board
          </h2>
          {announcements.length === 0 ? (
            <p className="text-xs text-slate-500 glass-card p-6 rounded-2xl">No active announcements.</p>
          ) : (
            announcements.map((ann) => (
              <div
                key={ann.id}
                className={`glass-card p-6 rounded-2xl border ${
                  ann.isImportant ? 'border-amber-500/30 bg-amber-500/5' : 'border-slate-200 dark:border-white/10'
                } space-y-2`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-400 px-2.5 py-0.5 rounded-md">
                    {ann.category}
                  </span>
                  {ann.isImportant && (
                    <span className="text-[10px] font-bold text-amber-500 flex items-center gap-1">
                      <AlertCircle size={12} /> Important Notice
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-bold">{ann.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{ann.content}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
