import React, { useState, useEffect } from 'react';
import { LogIn, LogOut, Clock, X, Calendar, AlertCircle } from 'lucide-react';

/**
 * Helper to get local date-time string formatted for <input type="datetime-local"> (YYYY-MM-DDTHH:mm)
 */
function toLocalDatetimeString(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date(date);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * GuestCheckInOutModal
 * Allows staff to review and set exact check-in and check-out timestamps with duration tracking.
 */
export default function GuestCheckInOutModal({
  isOpen,
  mode = 'in', // 'in' or 'out'
  visitor,
  submitting,
  onClose,
  onConfirm
}) {
  const [timeVal, setTimeVal] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTimeVal(toLocalDatetimeString(new Date()));
      setNotes('');
      setError('');
    }
  }, [isOpen, mode, visitor]);

  if (!isOpen || !visitor) return null;

  const isCheckIn = mode === 'in';
  const checkInTimeDate = visitor.latest_check_in ? new Date(visitor.latest_check_in) : null;
  const currentPickedDate = timeVal ? new Date(timeVal) : new Date();

  // Calculate duration if in check-out mode
  let durationMinutes = 0;
  if (!isCheckIn && checkInTimeDate && !isNaN(currentPickedDate.getTime())) {
    durationMinutes = Math.max(1, Math.round((currentPickedDate - checkInTimeDate) / (1000 * 60)));
  }

  const formatDuration = (mins) => {
    if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'}`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h} hr${h === 1 ? '' : 's'}${m > 0 ? ` ${m} min` : ''}`;
  };

  const handleSetNow = () => {
    setTimeVal(toLocalDatetimeString(new Date()));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!timeVal) {
      setError(`Please specify the ${isCheckIn ? 'check-in' : 'check-out'} time.`);
      return;
    }

    if (!isCheckIn && checkInTimeDate && currentPickedDate < checkInTimeDate) {
      setError('Check-out time cannot be earlier than the check-in time.');
      return;
    }

    onConfirm({
      visitorId: visitor.id,
      mode,
      timestamp: new Date(timeVal).toISOString(),
      notes: notes.trim()
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-md bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl ${isCheckIn ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'}`}>
              {isCheckIn ? <LogIn size={20} /> : <LogOut size={20} />}
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {isCheckIn ? 'Visitor Check-In Desk' : 'Visitor Check-Out Desk'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isCheckIn ? 'Record arrival time & grant library access' : 'Log departure & complete visit duration'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Visitor Card Brief */}
        <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Visitor</div>
            <div className="text-xs font-black text-slate-900 dark:text-white">{visitor.full_name}</div>
            <div className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-bold">{visitor.guest_code}</div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Type</div>
            <span className="badge badge-purple text-[10px] capitalize">
              {visitor.guest_type?.replace('_', ' ') || 'General'}
            </span>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 flex items-center gap-2 font-bold shadow-sm">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!isCheckIn && checkInTimeDate && (
            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Check-In Time:</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                {checkInTimeDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({checkInTimeDate.toLocaleDateString()})
              </span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Clock size={13} className="text-purple-500" />
                {isCheckIn ? 'Check-In Date & Time *' : 'Check-Out Date & Time *'}
              </label>
              <button
                type="button"
                onClick={handleSetNow}
                className="text-[10px] font-black text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
              >
                Set to Current Time
              </button>
            </div>
            <input
              type="datetime-local"
              required
              value={timeVal}
              onChange={(e) => {
                setTimeVal(e.target.value);
                if (error) setError('');
              }}
              className="input-field text-xs w-full font-mono bg-slate-50 dark:bg-[#111a30]"
            />
          </div>

          {!isCheckIn && durationMinutes > 0 && (
            <div className="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40 flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-300 font-medium">Calculated Duration:</span>
              <span className="font-black text-purple-700 dark:text-purple-300 font-mono text-xs">
                {formatDuration(durationMinutes)}
              </span>
            </div>
          )}

          <div>
            <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
              Desk Remarks / Notes (Optional)
            </label>
            <input
              type="text"
              placeholder={isCheckIn ? 'e.g. Access card #12 issued, reading room desk 4' : 'e.g. Access card returned, normal exit'}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field text-xs w-full"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn btn-secondary text-xs rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`btn text-xs rounded-xl font-bold flex items-center gap-1.5 text-white ${
                isCheckIn
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20'
                  : 'bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/20'
              }`}
            >
              {submitting ? (
                'Processing...'
              ) : isCheckIn ? (
                <>
                  <LogIn size={14} /> Confirm Check-In
                </>
              ) : (
                <>
                  <LogOut size={14} /> Confirm Check-Out
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
