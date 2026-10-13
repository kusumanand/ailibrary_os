'use client';
import React, { useState } from 'react';
import { Calendar, Plus, Trash2, CalendarDays, AlertCircle } from 'lucide-react';

/**
 * HolidaysSettingsTab
 * Single Responsibility: Holiday schedule management and overdue fine exemption dates.
 */
export default function HolidaysSettingsTab({
  holidays = [],
  onAddHoliday,
  onRemoveHoliday
}) {
  const [newDate, setNewDate] = useState('');
  const [newName, setNewName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const uniqueHolidays = React.useMemo(() => {
    const seen = new Set();
    return (holidays || []).filter((h) => {
      if (!h || !h.date || seen.has(h.date)) return false;
      seen.add(h.date);
      return true;
    });
  }, [holidays]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newDate || !newName) return;
    setIsSubmitting(true);
    try {
      await onAddHoliday(newDate, newName);
      setNewDate('');
      setNewName('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs p-6 space-y-6 max-w-3xl">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Calendar className="text-violet-600 dark:text-violet-400" size={18} />
          Holiday Calendar & Fine Exemption Schedule
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Registered holidays automatically waive circulation overdue fines and adjust return date calculations for borrowers.
        </p>
      </div>

      {/* Add Holiday Form */}
      <form autoComplete="off" onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2 bg-slate-50 dark:bg-[#0b1329] p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
        <input
          type="date"
          required
          value={newDate}
          onChange={(e) => setNewDate(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none"
        />
        <input
          type="text"
          placeholder="Holiday description (e.g. Independence Day, Winter Break)"
          required
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="flex-1 px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#111a30] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Plus size={14} /> {isSubmitting ? 'Adding...' : 'Add Holiday'}
        </button>
      </form>

      {/* List of Holidays */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
          <span>Scheduled Library Closures ({uniqueHolidays.length})</span>
          <span className="text-[10px] text-slate-400">Zero Fine Accumulation Days</span>
        </div>

        {uniqueHolidays.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-400 space-y-1">
            <CalendarDays size={28} className="mx-auto text-slate-400 dark:text-slate-500 mb-1" />
            <p className="font-bold text-slate-600 dark:text-slate-300">No scheduled holidays added yet</p>
            <p className="text-[11px]">Add state or national holidays above to automatically exempt fines</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            {uniqueHolidays.map((h) => (
              <div key={h.date} className="p-3.5 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-xs text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/40 px-2.5 py-1 rounded-lg border border-violet-200 dark:border-violet-900/50">
                    {h.date}
                  </span>
                  <span className="font-semibold text-xs text-slate-900 dark:text-white">{h.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveHoliday(h.date)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                  title="Remove Holiday"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
