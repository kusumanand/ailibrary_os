import React, { useRef, useEffect, useMemo } from 'react';
import { 
  Barcode, 
  Radio, 
  BookOpen, 
  User, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2, 
  Lock, 
  MapPin, 
  Layers,
  Sparkles
} from 'lucide-react';

/**
 * IssueBookKiosk
 * Single Responsibility: Renders book/copy selector, real RFID auto-population,
 * barcode scanner synchronization, member binding, and smart due date calculation.
 */
export default function IssueBookKiosk({
  books = [],
  selectedCopyId,
  setSelectedCopyId,
  selectedRfid,
  setSelectedRfid,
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
  onSubmit,
  activeTenantTier = 'basic',
  activeBranchId = null
}) {
  const barcodeInputRef = useRef(null);
  const lastSubmitTimeRef = useRef(0);

  // Derive flat list of all physically available copies
  const availableCopies = useMemo(() => {
    const list = [];
    (books || []).forEach((b) => {
      if (Array.isArray(b.copies) && b.copies.length > 0) {
        b.copies.forEach((c) => {
          if (c.status === 'available') {
            const matchesBranch = !activeBranchId || activeBranchId === 'all' || !c.branchId || c.branchId === activeBranchId;
            if (matchesBranch) {
              list.push({
                copyId: c.id,
                bookId: b.id,
                bookTitle: b.title,
                author: b.author,
                isbn: b.isbn,
                category: b.category,
                barcode: c.barcode,
                rfidTag: c.rfidTag || c.rfidTagId || '',
                copyNumber: c.copyNumber || 1,
                branchName: c.branchName || 'Main Branch',
                branchCode: c.branchCode || '',
                rack: c.rack || null,
                condition: c.condition || 'good'
              });
            }
          }
        });
      }
    });
    return list;
  }, [books, activeBranchId]);

  // Group available copies by Book Title for clean UX presentation
  const groupedCopies = useMemo(() => {
    const map = new Map();
    availableCopies.forEach((item) => {
      if (!map.has(item.bookTitle)) {
        map.set(item.bookTitle, []);
      }
      map.get(item.bookTitle).push(item);
    });
    return map;
  }, [availableCopies]);

  // Currently selected copy object
  const currentCopy = useMemo(() => {
    if (selectedCopyId) {
      return availableCopies.find((c) => c.copyId === selectedCopyId) || null;
    }
    if (scanBarcode) {
      return availableCopies.find((c) => c.barcode === scanBarcode.trim() || c.rfidTag === scanBarcode.trim()) || null;
    }
    return null;
  }, [selectedCopyId, scanBarcode, availableCopies]);

  // Check if RFID is strictly required by subscription tier (Premium tier)
  const isRfidMandated = (activeTenantTier || '').toLowerCase() === 'premium';
  const hasMissingRfid = Boolean(currentCopy && !currentCopy.rfidTag);
  const isBlockedByRfid = Boolean(isRfidMandated && hasMissingRfid);

  // Handle Book / Copy Selection from Dropdown
  const handleCopySelect = (copyId) => {
    if (typeof setSelectedCopyId === 'function') {
      setSelectedCopyId(copyId);
    }
    if (!copyId) {
      if (typeof setScanBarcode === 'function') setScanBarcode('');
      if (typeof setSelectedRfid === 'function') setSelectedRfid('');
      return;
    }

    const found = availableCopies.find((c) => c.copyId === copyId);
    if (found) {
      if (typeof setScanBarcode === 'function') setScanBarcode(found.barcode);
      // Auto-fill and refresh the exact physical RFID tag
      if (typeof setSelectedRfid === 'function') setSelectedRfid(found.rfidTag || '');
    } else {
      if (typeof setSelectedRfid === 'function') setSelectedRfid('');
    }
  };

  // Handle manual or USB HID barcode scan input
  const handleBarcodeChange = (val) => {
    if (typeof setScanBarcode === 'function') setScanBarcode(val);
    const matched = availableCopies.find((c) => c.barcode === val.trim() || (c.rfidTag && c.rfidTag === val.trim()));
    if (matched) {
      if (typeof setSelectedCopyId === 'function') setSelectedCopyId(matched.copyId);
      if (typeof setSelectedRfid === 'function') setSelectedRfid(matched.rfidTag || '');
    } else {
      if (typeof setSelectedCopyId === 'function') setSelectedCopyId('');
      if (typeof setSelectedRfid === 'function') setSelectedRfid('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      const now = Date.now();
      if (now - lastSubmitTimeRef.current < 400) {
        e.preventDefault();
        return;
      }
      lastSubmitTimeRef.current = now;

      if ((!scanBarcode.trim() && !selectedCopyId) || isSaving || isBlockedByRfid) {
        e.preventDefault();
        return;
      }
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastSubmitTimeRef.current < 350 && lastSubmitTimeRef.current !== 0) {
      return;
    }
    lastSubmitTimeRef.current = now;

    if (isBlockedByRfid) {
      return;
    }

    if (typeof onSubmit === 'function') {
      onSubmit(e);
    }
  };

  return (
    <div className="glass-card max-w-2xl mx-auto p-6 sm:p-8 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl rounded-2xl">
      {/* Kiosk Header */}
      <div className="flex items-center justify-between pb-5 mb-6 border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 border border-indigo-500/20">
            <Barcode size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-black text-base text-slate-900 dark:text-white">Issue Book Desk</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                RFID & Barcode Sync
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select available catalog copy or scan physical RFID/Barcode to bind to member
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
          <CheckCircle2 size={14} /> {availableCopies.length} Available Copies
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-5">
        {/* 1. Book / Available Copy Dropdown Field */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <BookOpen size={14} className="text-indigo-500" /> Select Available Book / Physical Copy
            </span>
            <span className="text-[11px] font-normal text-slate-400">
              {availableCopies.length > 0 ? `${availableCopies.length} copies ready` : 'No copies available'}
            </span>
          </label>
          <select
            className="input-field w-full py-2.5 px-3 text-xs bg-slate-50 dark:bg-[#111a30] border border-slate-200 dark:border-white/10 rounded-xl focus:ring-2 focus:ring-indigo-500/20 font-medium text-slate-800 dark:text-slate-200"
            value={selectedCopyId || ''}
            onChange={(e) => handleCopySelect(e.target.value)}
          >
            <option value="">-- Choose a book copy to issue --</option>
            {Array.from(groupedCopies.entries()).map(([title, copies]) => (
              <optgroup key={title} label={`${title} (${copies.length} ${copies.length === 1 ? 'copy' : 'copies'} available)`}>
                {copies.map((c) => (
                  <option key={c.copyId} value={c.copyId}>
                    {c.bookTitle} — Copy #{c.copyNumber} [{c.barcode}] {c.rfidTag ? `(RFID: ${c.rfidTag})` : '(No RFID)'} • {c.branchName}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* 2. Auto-Populated Real RFID Tag & Barcode Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Real RFID Tag (Read-Only & Auto-Populated) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Radio size={14} className="text-cyan-500" /> RFID Tag (Auto-Populated)
              </span>
              <span className="text-[10px] text-slate-400 flex items-center gap-0.5 font-medium">
                <Lock size={10} /> Read-only
              </span>
            </label>
            <div className="relative">
              <input
                type="text"
                className={`input-field font-mono text-xs w-full py-2.5 pl-3 pr-8 rounded-xl ${
                  selectedRfid 
                    ? 'bg-cyan-500/5 dark:bg-cyan-500/10 border-cyan-500/30 text-cyan-700 dark:text-cyan-300 font-bold' 
                    : 'bg-slate-100 dark:bg-[#070d18] border-slate-200 dark:border-white/10 text-slate-400'
                }`}
                value={selectedRfid || ''}
                readOnly
                placeholder="Auto-synced from physical copy"
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                <Radio size={14} className={selectedRfid ? 'text-cyan-500 animate-pulse' : ''} />
              </div>
            </div>
          </div>

          {/* Physical Barcode Input (Scanner Compatible) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Barcode size={14} className="text-indigo-500" /> Book Barcode
              </span>
              <span className="text-[10px] text-slate-400">USB/HID Scanner Ready</span>
            </label>
            <input
              ref={barcodeInputRef}
              className="input-field font-mono text-xs w-full py-2.5 px-3 bg-slate-50 dark:bg-[#111a30] border border-slate-200 dark:border-white/10 rounded-xl"
              value={scanBarcode || ''}
              onChange={(e) => handleBarcodeChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. BAR-MET-9901"
              autoComplete="off"
              required
            />
          </div>
        </div>

        {/* 3. Missing RFID Warning & Validation Banner */}
        {hasMissingRfid && (
          <div className={`p-3.5 rounded-xl border text-xs flex items-start gap-3 ${
            isRfidMandated 
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400' 
              : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400'
          }`}>
            <AlertTriangle size={18} className="shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">
                {isRfidMandated ? 'RFID Tag Required for Circulation' : 'Notice: Unassigned RFID Tag'}
              </div>
              <p className="mt-0.5 opacity-90">
                {isRfidMandated 
                  ? 'Your current library tier enforces RFID tag validation before issuing. This physical copy lacks an RFID tag and cannot be checked out until paired.' 
                  : 'This physical copy does not have an RFID tag registered. It can still be issued via barcode tracking.'}
              </p>
            </div>
          </div>
        )}

        {/* 4. Selected Copy Physical Details Pill */}
        {currentCopy && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#111a30]/80 border border-slate-200 dark:border-white/10 text-xs space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-slate-900 dark:text-white truncate max-w-[280px]">
                {currentCopy.bookTitle}
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                Copy #{currentCopy.copyNumber}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/60 dark:border-white/5">
              <div className="flex items-center gap-1.5 truncate">
                <MapPin size={12} className="text-indigo-400 shrink-0" />
                <span className="truncate">{currentCopy.branchName}</span>
              </div>
              <div className="flex items-center gap-1.5 truncate">
                <Layers size={12} className="text-emerald-400 shrink-0" />
                <span className="truncate">{currentCopy.rack || 'Shelf A / Main'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span className="capitalize">{currentCopy.condition} condition</span>
              </div>
            </div>
          </div>
        )}

        {/* 5. Select Member */}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
            <User size={14} className="text-indigo-500" /> Select Registered Member
          </label>
          <select
            className="input-field w-full py-2.5 px-3 text-xs bg-slate-50 dark:bg-[#111a30] border border-slate-200 dark:border-white/10 rounded-xl focus:ring-2 focus:ring-indigo-500/20 font-medium"
            value={scanMemberId || ''}
            onChange={(e) => setScanMemberId(e.target.value)}
            required
          >
            <option value="" disabled>-- Select a registered borrower --</option>
            {memberList.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name || m.fullName} ({m.membershipPlan || 'Standard'}) • {m.email}
              </option>
            ))}
          </select>
        </div>

        {/* 6. Borrow Duration & Holiday-Aware Skip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Calendar size={14} className="text-indigo-500" /> Borrow Duration (Days)
            </label>
            <input
              type="number"
              min="1"
              max="90"
              className="input-field text-xs w-full py-2 px-3 bg-slate-50 dark:bg-[#111a30] border border-slate-200 dark:border-white/10 rounded-xl"
              value={borrowDays}
              onChange={(e) => setBorrowDays(parseInt(e.target.value, 10) || 14)}
            />
          </div>
          <div className="flex items-center sm:pt-6">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                checked={holidayAware}
                onChange={(e) => setHolidayAware(e.target.checked)}
              />
              <span>Holiday-Aware Auto Skip (Sundays & Closed Days)</span>
            </label>
          </div>
        </div>

        {/* 7. Smart Due Date Banner */}
        <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-800 dark:text-cyan-300 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-medium">
            <Sparkles size={14} className="text-indigo-500 dark:text-cyan-400" /> Calculated Smart Due Date:
          </span>
          <strong className="font-mono text-sm tracking-wide bg-white/60 dark:bg-black/30 px-2.5 py-0.5 rounded-lg border border-indigo-500/10">
            {dueDateCalculated}
          </strong>
        </div>

        {/* 8. Submit Button */}
        <button
          type="submit"
          className="btn btn-primary w-full py-3.5 text-xs font-bold rounded-xl shadow-lg hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isSaving || isBlockedByRfid || (!scanBarcode && !selectedCopyId) || !scanMemberId}
        >
          {isSaving ? (
            'Recording Circulation Loan in Ledger...'
          ) : isBlockedByRfid ? (
            'Cannot Issue: Missing Mandated RFID Tag'
          ) : (
            <>
              <CheckCircle2 size={16} /> Confirm & Issue Book Loan
            </>
          )}
        </button>
      </form>
    </div>
  );
}
