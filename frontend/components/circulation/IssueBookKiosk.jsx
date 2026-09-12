import React, { useRef, useEffect } from 'react';
import { Barcode } from 'lucide-react';

/**
 * IssueBookKiosk
 * Single Responsibility: Renders barcode scanner and issue form for circulating books to members,
 * supporting rapid USB/HID hardware scanner bursts and manual keyboard entry with debounce protection.
 */
export default function IssueBookKiosk({
  scanBarcode,
  setScanBarcode,
  scanMemberId,
  setScanMemberId,
  memberList = [],
  borrowDays,
  setBorrowDays,
  holidayAware,
  setHolidayAware,
  dueDateCalculated,
  isSaving,
  onSubmit
}) {
  const inputRef = useRef(null);
  const lastSubmitTimeRef = useRef(0);

  // Auto-focus barcode input on mount and after save finishes
  useEffect(() => {
    if (!isSaving && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isSaving]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      const now = Date.now();
      // Debounce rapid consecutive Enter events (from HID scanners \r\n or duplicate trigger)
      if (now - lastSubmitTimeRef.current < 400) {
        e.preventDefault();
        return;
      }
      lastSubmitTimeRef.current = now;

      if (!scanBarcode.trim() || isSaving) {
        e.preventDefault();
        return;
      }
      // Let form onSubmit handle standard submission
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastSubmitTimeRef.current < 350 && lastSubmitTimeRef.current !== 0) {
      return;
    }
    lastSubmitTimeRef.current = now;
    if (typeof onSubmit === 'function') {
      onSubmit(e);
    }
  };

  return (
    <div className="glass-card max-w-xl mx-auto p-6 sm:p-8 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl">
      <div className="flex items-center gap-3 mb-6 border-b border-slate-200 dark:border-white/10 pb-4">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
          <Barcode size={22} />
        </div>
        <div>
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Issue Book Kiosk</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Scan book barcode & bind to member (HID/USB Scanner Ready)</p>
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Book Barcode / RFID Tag</label>
          <input
            ref={inputRef}
            className="input-field font-mono"
            value={scanBarcode}
            onChange={(e) => setScanBarcode(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="BAR-9780134685991-01"
            autoComplete="off"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Select Member</label>
          <select
            className="input-field"
            value={scanMemberId}
            onChange={(e) => setScanMemberId(e.target.value)}
            required
          >
            <option value="" disabled>Select a registered member...</option>
            {memberList.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.membershipPlan || 'Standard'})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Borrow Duration (Days)</label>
            <input
              type="number"
              className="input-field"
              value={borrowDays}
              onChange={(e) => setBorrowDays(parseInt(e.target.value, 10))}
            />
          </div>
          <div className="flex items-center sm:pt-5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                checked={holidayAware}
                onChange={(e) => setHolidayAware(e.target.checked)}
              />
              Holiday-Aware Skip
            </label>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-700 dark:text-cyan-300 flex items-center justify-between">
          <span>Calculated Smart Due Date:</span>
          <strong className="font-mono text-sm">{dueDateCalculated}</strong>
        </div>

        <button type="submit" className="btn btn-primary w-full py-3 text-xs rounded-xl" disabled={isSaving}>
          {isSaving ? 'Processing Loan...' : 'Confirm & Issue Book Loan'}
        </button>
      </form>
    </div>
  );
}
