'use client';
import React, { useState, useEffect } from 'react';
import { Sparkles, Calendar, Clock, MapPin, Users, Building2, X, Check } from 'lucide-react';

/**
 * Format Date to YYYY-MM-DDThh:mm for datetime-local input
 */
function toDateTimeLocal(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * GuestAddEditEventModal
 * Single Responsibility: Modal form for scheduling a new library event or editing an existing one.
 */
export default function GuestAddEditEventModal({
  isOpen,
  mode = 'add', // 'add' | 'edit'
  eventData = null,
  branches = [],
  activeBranchId,
  submitting,
  onClose,
  onSubmit
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    eventType: 'workshop',
    location: '',
    startTime: '',
    endTime: '',
    capacity: 50,
    status: 'upcoming',
    isPublic: true,
    branchId: ''
  });
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (mode === 'edit' && eventData) {
      setForm({
        title: eventData.title || '',
        description: eventData.description || '',
        eventType: eventData.event_type || 'workshop',
        location: eventData.location || '',
        startTime: toDateTimeLocal(eventData.start_time),
        endTime: toDateTimeLocal(eventData.end_time),
        capacity: eventData.capacity || 50,
        status: eventData.status || 'upcoming',
        isPublic: eventData.is_public !== false,
        branchId: eventData.branch_id || ''
      });
    } else {
      // Default to tomorrow 10:00 AM
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      const tomorrowEnd = new Date(tomorrow);
      tomorrowEnd.setHours(12, 0, 0, 0);

      setForm({
        title: '',
        description: '',
        eventType: 'workshop',
        location: 'Main Library Hall',
        startTime: toDateTimeLocal(tomorrow),
        endTime: toDateTimeLocal(tomorrowEnd),
        capacity: 50,
        status: 'upcoming',
        isPublic: true,
        branchId: activeBranchId || ''
      });
    }
    setValidationError('');
  }, [mode, eventData, isOpen, activeBranchId]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setValidationError('Please provide an event title.');
      return;
    }
    if (!form.startTime) {
      setValidationError('Please select the event start date and time.');
      return;
    }
    if (form.endTime && new Date(form.endTime) <= new Date(form.startTime)) {
      setValidationError('Event end time must be after start time.');
      return;
    }
    setValidationError('');
    onSubmit({
      ...form,
      capacity: parseInt(form.capacity, 10) || 50,
      branchId: form.branchId || activeBranchId || null
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl max-h-[90vh] sm:max-h-[85vh] flex flex-col bg-white dark:bg-[#0f172a] border border-purple-500/30 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles size={18} className="text-purple-500" />
            {mode === 'edit' ? 'Edit Scheduled Event' : 'Schedule New Library Event & Workshop'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-6 overflow-y-auto custom-scrollbar flex-1 min-h-0 space-y-4 text-xs">
            {validationError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-bold text-xs">
                {validationError}
              </div>
            )}

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Event Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. AI In Modern Research Workshop"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="input-field text-xs w-full font-bold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Event Category / Type
                </label>
                <select
                  value={form.eventType}
                  onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                  className="input-field text-xs w-full font-semibold"
                >
                  <option value="workshop">Interactive Workshop</option>
                  <option value="seminar">Academic Seminar</option>
                  <option value="book_fair">Book Fair & Exhibition</option>
                  <option value="reading_session">Author Reading & Discussion</option>
                  <option value="community">Community Outreach</option>
                  <option value="exhibition">Archival Showcase</option>
                  <option value="other">Special Event</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="input-field text-xs w-full font-semibold"
                >
                  <option value="upcoming">Upcoming</option>
                  <option value="ongoing">Ongoing / In-Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 flex items-center gap-1">
                  <Calendar size={12} /> Start Date & Time <span className="text-rose-500">*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="input-field text-xs w-full font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 flex items-center gap-1">
                  <Clock size={12} /> End Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="input-field text-xs w-full font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 flex items-center gap-1">
                  <MapPin size={12} /> Venue / Location / Room
                </label>
                <input
                  type="text"
                  placeholder="e.g. Conference Hall A, 2nd Floor"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="input-field text-xs w-full"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 flex items-center gap-1">
                  <Users size={12} /> Capacity (Max Attendees)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={form.capacity}
                  onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                  className="input-field text-xs w-full"
                />
              </div>
            </div>

            {branches.length > 0 && (
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1 flex items-center gap-1">
                  <Building2 size={12} /> Library Branch
                </label>
                <select
                  value={form.branchId}
                  onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                  className="input-field text-xs w-full font-semibold"
                >
                  <option value="">All Branches / Main Campus</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Event Description & Guest Participation Guidelines
              </label>
              <textarea
                rows={3}
                placeholder="Details regarding agenda, materials required, and visitor admission rules..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input-field text-xs w-full resize-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="event_is_public"
                checked={form.isPublic}
                onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
                className="rounded text-purple-600 focus:ring-purple-500"
              />
              <label htmlFor="event_is_public" className="font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                Open to Public & Walk-in Visitors
              </label>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#070d19]/60 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-secondary text-xs rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary text-xs rounded-xl flex items-center gap-1.5 shadow-md"
            >
              {submitting ? 'Saving...' : mode === 'edit' ? 'Update Event' : 'Schedule Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
