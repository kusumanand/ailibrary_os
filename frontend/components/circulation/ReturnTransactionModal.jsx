'use client';
import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Calendar,
  Clock,
  IndianRupee,
  Receipt,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  History,
  Info,
  CreditCard,
  Wallet,
  Sparkles,
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import { api } from '../../lib/api';

/**
 * ReturnTransactionModal
 * Single, clean, transaction-based return workflow for LIBRARICORE.
 * 
 * Features:
 * 1. Unified loan transaction details (Member, Book, Barcode, Due Date, Days Borrowed, Overdue Days)
 * 2. Single selection control for Transaction Outcome: Returned | Lost | Damaged (plus optional Renew tab)
 * 3. Automatic backend-aligned fine calculation (Late fine, Lost fee, Damage severity presets)
 * 4. Transparent breakdown showing Previous Outstanding Fines separately from Current Transaction
 * 5. Dynamic payment calculator (Paid Today, Remaining Balance, Auto-determined status: PAID / PARTIAL / UNPAID)
 * 6. Historical payment tracking table
 * 7. Confirmation summary modal review before final commit
 */
export default function ReturnTransactionModal({
  record,
  onClose,
  onComplete,
  onRenew,
  isProcessing = false
}) {
  // Transaction mode: 'return' | 'renew'
  const [transactionType, setTransactionType] = useState('return');

  // Outcome selection: 'returned' | 'lost' | 'damaged'
  const [outcome, setOutcome] = useState('returned');

  // Return Date
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);

  // Damage settings
  const [damageSeverity, setDamageSeverity] = useState('minor'); // 'minor' | 'moderate' | 'severe' | 'custom'
  const [customDamageFine, setCustomDamageFine] = useState('50.00');
  const [damageReason, setDamageReason] = useState('Torn / missing pages');
  const [customDamageReason, setCustomDamageReason] = useState('');

  // Lost settings
  const [replacementCharge, setReplacementCharge] = useState('500.00');

  // Payment settings
  const [paidAmount, setPaidAmount] = useState('0.00');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [remarks, setRemarks] = useState('');

  // Renewal settings
  const [renewDays, setRenewDays] = useState(14);

  // Loaded details from backend
  const [backendDetails, setBackendDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Step state: 'form' | 'confirm'
  const [viewStep, setViewStep] = useState('form');
  const [showHistory, setShowHistory] = useState(false);

  // Fetch complete return details & previous outstanding on open
  useEffect(() => {
    if (!record?.id) return;
    let isMounted = true;
    setIsLoadingDetails(true);
    setErrorMsg('');

    api.get(`/circulation/${record.id}/return-details`)
      .then((res) => {
        if (!isMounted) return;
        setBackendDetails(res);
        if (res.record?.purchasePrice) {
          setReplacementCharge(parseFloat(res.record.purchasePrice).toFixed(2));
        }
      })
      .catch((err) => {
        console.warn('Could not fetch return details, falling back to local record:', err.message);
      })
      .finally(() => {
        if (isMounted) setIsLoadingDetails(false);
      });

    return () => { isMounted = false; };
  }, [record?.id]);

  // Derived loan properties
  const effectiveRecord = useMemo(() => backendDetails?.record || record || {}, [backendDetails?.record, record]);
  const finePerDay = parseFloat(backendDetails?.calculation?.dailyFineRate || effectiveRecord.dailyFineRate || effectiveRecord.finePerDay || 2.00);
  const previousOutstanding = parseFloat(backendDetails?.previousOutstanding || 0);
  const paymentsHistory = backendDetails?.payments || [];
  const bookValue = parseFloat(effectiveRecord.purchasePrice || effectiveRecord.bookPrice || 500.00);

  // Automatic Calculation based on dates and selected outcome
  const calculations = useMemo(() => {
    if (!effectiveRecord.issueDate && !effectiveRecord.issued_at) {
      return {
        daysBorrowed: 0,
        daysOverdue: 0,
        lateFine: 0,
        lostCharge: 0,
        damageCharge: 0,
        currentTransactionFine: 0,
        totalOutstanding: previousOutstanding,
        paidToday: 0,
        remainingBalance: previousOutstanding,
        paymentStatus: previousOutstanding > 0 ? 'UNPAID' : 'NO_FINE'
      };
    }

    const issueDateObj = new Date(effectiveRecord.issueDate || effectiveRecord.issued_at);
    issueDateObj.setHours(0, 0, 0, 0);

    const dueDateObj = new Date(effectiveRecord.dueDate || effectiveRecord.due_date);
    dueDateObj.setHours(0, 0, 0, 0);

    const returnDateObj = returnDate ? new Date(returnDate) : new Date();
    returnDateObj.setHours(0, 0, 0, 0);

    const daysBorrowed = Math.max(0, Math.round((returnDateObj - issueDateObj) / 86400000));
    const daysOverdue = Math.max(0, Math.round((returnDateObj - dueDateObj) / 86400000));
    const lateFinePaise = Math.round(daysOverdue * finePerDay * 100);
    let lostChargePaise = 0;
    let damageChargePaise = 0;

    if (outcome === 'lost') {
      lostChargePaise = Math.max(0, Math.round(parseFloat(replacementCharge || bookValue || 500.00) * 100));
    } else if (outcome === 'damaged') {
      if (damageSeverity === 'minor') damageChargePaise = 5000;
      else if (damageSeverity === 'moderate') damageChargePaise = 15000;
      else if (damageSeverity === 'severe') damageChargePaise = 30000;
      else damageChargePaise = Math.max(0, Math.round(parseFloat(customDamageFine || 0) * 100));
    }

    const currentTransactionFinePaise = lateFinePaise + lostChargePaise + damageChargePaise;
    const previousOutstandingPaise = Math.round(previousOutstanding * 100);
    const totalOutstandingPaise = currentTransactionFinePaise + previousOutstandingPaise;

    const paidTodayPaise = Math.max(0, Math.round(parseFloat(paidAmount || 0) * 100));
    const remainingBalancePaise = Math.max(0, totalOutstandingPaise - paidTodayPaise);

    let paymentStatus = 'NO_FINE';
    if (totalOutstandingPaise > 0) {
      if (paidTodayPaise <= 0) {
        paymentStatus = 'UNPAID';
      } else if (paidTodayPaise < totalOutstandingPaise) {
        paymentStatus = 'PARTIALLY PAID';
      } else {
        paymentStatus = 'PAID';
      }
    }

    return {
      daysBorrowed,
      daysOverdue,
      lateFine: lateFinePaise / 100,
      lostCharge: lostChargePaise / 100,
      damageCharge: damageChargePaise / 100,
      currentTransactionFine: currentTransactionFinePaise / 100,
      totalOutstanding: totalOutstandingPaise / 100,
      paidToday: paidTodayPaise / 100,
      remainingBalance: remainingBalancePaise / 100,
      paymentStatus
    };
  }, [
    effectiveRecord,
    returnDate,
    outcome,
    finePerDay,
    damageSeverity,
    customDamageFine,
    replacementCharge,
    bookValue,
    previousOutstanding,
    paidAmount
  ]);

  if (!record) return null;

  // Handle Quick Payment Fill
  const handleQuickPay = (amount) => {
    setPaidAmount(parseFloat(amount).toFixed(2));
  };

  // Submit Final Transaction
  const handleConfirmSubmit = async () => {
    setErrorMsg('');
    try {
      const finalDamageReason = damageReason === 'Other' ? (customDamageReason || 'Other physical damage') : damageReason;
      await onComplete({
        circulationId: record.id,
        outcome,
        returnDate,
        damageSeverity: outcome === 'damaged' ? damageSeverity : undefined,
        damageReason: outcome === 'damaged' ? finalDamageReason : undefined,
        damageFine: outcome === 'damaged' ? calculations.damageCharge : undefined,
        replacementCharge: outcome === 'lost' ? calculations.lostCharge : undefined,
        remarks: remarks || undefined,
        paidAmount: calculations.paidToday,
        paymentMethod: calculations.paidToday > 0 ? paymentMethod : undefined,
        breakdown: calculations
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to complete return transaction');
    }
  };

  // Submit Renewal
  const handleRenewSubmit = async () => {
    if (typeof onRenew === 'function') {
      try {
        await onRenew({ id: record.id, borrowDays: renewDays });
        onClose();
      } catch (err) {
        setErrorMsg(err.message || 'Failed to renew book');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-[#0f172a] rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <RotateCcw size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Circulation Desk Transaction</span>
                <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/50">
                  #{record.barcode}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Single transaction flow for Returns, Renewals, Fine Assessments & Settlements
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body Container */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-4">
          
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
              <AlertOctagon size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Loan & Member Summary Information Banner */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-2.5 border-b border-slate-200/60 dark:border-slate-800">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Book Information</span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{effectiveRecord.bookTitle || record.bookTitle}</h3>
                <p className="text-xs text-slate-500">By {effectiveRecord.bookAuthor || effectiveRecord.author || 'Author'}</p>
              </div>
              <div className="text-left sm:text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Borrower</span>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{effectiveRecord.memberName || record.memberName}</div>
                <div className="text-[11px] font-mono text-slate-500">ID: {effectiveRecord.memberId || record.memberId}</div>
              </div>
            </div>

            {/* Loan Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block font-medium">Issue Date</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {effectiveRecord.issueDate ? new Date(effectiveRecord.issueDate).toLocaleDateString() : 'N/A'}
                </span>
              </div>

              <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block font-medium">Due Date</span>
                <span className={`font-bold ${calculations.daysOverdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>
                  {effectiveRecord.dueDate ? new Date(effectiveRecord.dueDate).toLocaleDateString() : 'N/A'}
                </span>
              </div>

              <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block font-medium">Days Borrowed</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {calculations.daysBorrowed} Days
                </span>
              </div>

              <div className="p-2 rounded-lg bg-white dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <span className="text-[10px] text-slate-400 block font-medium">Overdue Status</span>
                <span className={`font-bold ${calculations.daysOverdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {calculations.daysOverdue > 0 ? `${calculations.daysOverdue} Days Late` : 'On Time'}
                </span>
              </div>
            </div>
          </div>

          {/* VIEW STEP 1: FORM & INTERACTIVE SELECTION */}
          {viewStep === 'form' && (
            <div className="space-y-4">
              
              {/* Transaction Type Segmented Switch (Return vs Renew) */}
              <div className="flex items-center justify-between p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setTransactionType('return')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    transactionType === 'return'
                      ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <CheckCircle2 size={13} />
                  <span>Return Transaction</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTransactionType('renew')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    transactionType === 'renew'
                      ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <RotateCcw size={13} />
                  <span>Renew Borrowing Loan</span>
                </button>
              </div>

              {/* RENEWAL WORKFLOW */}
              {transactionType === 'renew' && (
                <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 space-y-3 animate-in fade-in duration-150">
                  <div className="flex items-start gap-2.5">
                    <Info size={16} className="text-indigo-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-200">Extend Loan Due Date</h4>
                      <p className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                        Renewal resets the due date based on current loan policies without charging late fees.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Extend by Borrow Days
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="90"
                        value={renewDays}
                        onChange={(e) => setRenewDays(parseInt(e.target.value, 10) || 14)}
                        className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 font-bold text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        New Smart Due Date
                      </label>
                      <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {(() => {
                          const d = new Date();
                          d.setDate(d.getDate() + (renewDays || 14));
                          return d.toLocaleDateString();
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* RETURN WORKFLOW */}
              {transactionType === 'return' && (
                <>
                  {/* Actual Return Date Picker */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Calendar size={14} className="text-indigo-500" />
                      <span>Actual Return Date:</span>
                    </label>
                    <input
                      type="date"
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 font-bold text-slate-800 dark:text-slate-200"
                    />
                  </div>

                  {/* Section 1: Transaction Outcome Selection (Radio / Segmented) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Transaction Outcome
                    </label>
                    <div className="grid grid-cols-3 gap-2.5">
                      
                      {/* 1. Returned */}
                      <button
                        type="button"
                        onClick={() => setOutcome('returned')}
                        className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition cursor-pointer ${
                          outcome === 'returned'
                            ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 ring-2 ring-emerald-500/20 shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <CheckCircle2 size={16} className={outcome === 'returned' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'} />
                          <span className={`h-2.5 w-2.5 rounded-full ${outcome === 'returned' ? 'bg-emerald-500' : 'bg-transparent border border-slate-300 dark:border-slate-600'}`} />
                        </div>
                        <span className="text-xs font-bold">Returned</span>
                        <span className="text-[10px] text-slate-400 font-normal">Normal / on-time or late</span>
                      </button>

                      {/* 2. Lost */}
                      <button
                        type="button"
                        onClick={() => setOutcome('lost')}
                        className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition cursor-pointer ${
                          outcome === 'lost'
                            ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 ring-2 ring-rose-500/20 shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <AlertOctagon size={16} className={outcome === 'lost' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'} />
                          <span className={`h-2.5 w-2.5 rounded-full ${outcome === 'lost' ? 'bg-rose-500' : 'bg-transparent border border-slate-300 dark:border-slate-600'}`} />
                        </div>
                        <span className="text-xs font-bold">Lost</span>
                        <span className="text-[10px] text-slate-400 font-normal">Copy lost / replacement fee</span>
                      </button>

                      {/* 3. Damaged */}
                      <button
                        type="button"
                        onClick={() => setOutcome('damaged')}
                        className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition cursor-pointer ${
                          outcome === 'damaged'
                            ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 ring-2 ring-amber-500/20 shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <AlertTriangle size={16} className={outcome === 'damaged' ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'} />
                          <span className={`h-2.5 w-2.5 rounded-full ${outcome === 'damaged' ? 'bg-amber-500' : 'bg-transparent border border-slate-300 dark:border-slate-600'}`} />
                        </div>
                        <span className="text-xs font-bold">Damaged</span>
                        <span className="text-[10px] text-slate-400 font-normal">Physical damage assessment</span>
                      </button>
                    </div>
                  </div>

                  {/* Outcome Specific Controls */}
                  {/* Outcome = RETURNED */}
                  {outcome === 'returned' && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-2 animate-in fade-in duration-100">
                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Return Status:</span>
                        <span className={`font-bold ${calculations.daysOverdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {calculations.daysOverdue > 0 ? `Late Return (${calculations.daysOverdue} Days Overdue)` : 'On Time Return'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                        <span>Configured Daily Fine Rate:</span>
                        <span className="font-mono font-bold">₹{finePerDay.toFixed(2)} / day</span>
                      </div>
                      <div className="flex justify-between items-center font-bold text-slate-900 dark:text-white pt-1.5 border-t border-slate-200/60 dark:border-slate-800">
                        <span>Late Fine:</span>
                        <span className={calculations.lateFine > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                          ₹{calculations.lateFine.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Outcome = LOST */}
                  {outcome === 'lost' && (
                    <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-3 animate-in fade-in duration-100">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-rose-900 dark:text-rose-200 font-bold">Book Replacement Value:</span>
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200">₹{bookValue.toFixed(2)}</span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-rose-900 dark:text-rose-200 flex justify-between">
                          <span>Lost Book Charge / Replacement Fee (₹)</span>
                          <span className="text-[10px] font-normal text-slate-500">Configurable book fee</span>
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={replacementCharge}
                          onChange={(e) => setReplacementCharge(e.target.value)}
                          className="w-full text-xs rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200 font-bold"
                        />
                      </div>

                      {calculations.lateFine > 0 && (
                        <div className="flex justify-between text-xs text-rose-700 dark:text-rose-300">
                          <span>Applicable Overdue Fine ({calculations.daysOverdue} days):</span>
                          <span className="font-bold">₹{calculations.lateFine.toFixed(2)}</span>
                        </div>
                      )}

                      <p className="text-[11px] text-rose-700/90 dark:text-rose-300/80">
                        ℹ️ The copy will be marked as <strong className="font-bold">LOST</strong> and locked from borrowing.
                      </p>
                    </div>
                  )}

                  {/* Outcome = DAMAGED */}
                  {outcome === 'damaged' && (
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-3 animate-in fade-in duration-100">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-amber-900 dark:text-amber-200">
                          Damage Severity Level
                        </label>
                        <div className="grid grid-cols-4 gap-1.5 text-xs">
                          {[
                            { key: 'minor', label: 'Minor', fee: 50 },
                            { key: 'moderate', label: 'Moderate', fee: 150 },
                            { key: 'severe', label: 'Severe', fee: 300 },
                            { key: 'custom', label: 'Custom', fee: null }
                          ].map((lvl) => (
                            <button
                              key={lvl.key}
                              type="button"
                              onClick={() => setDamageSeverity(lvl.key)}
                              className={`py-1.5 px-2 rounded-lg border font-bold text-center transition cursor-pointer ${
                                damageSeverity === lvl.key
                                  ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-amber-300 dark:border-amber-800/60'
                              }`}
                            >
                              <div className="text-[11px]">{lvl.label}</div>
                              <div className="text-[10px] font-normal opacity-90">{lvl.fee !== null ? `₹${lvl.fee}` : 'Manual'}</div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {damageSeverity === 'custom' && (
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-amber-900 dark:text-amber-200">
                            Custom Damage Charge (₹)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={customDamageFine}
                            onChange={(e) => setCustomDamageFine(e.target.value)}
                            className="w-full text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200 font-bold"
                          />
                        </div>
                      )}

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-amber-900 dark:text-amber-200">
                          Damage Reason / Defect
                        </label>
                        <select
                          value={damageReason}
                          onChange={(e) => setDamageReason(e.target.value)}
                          className="w-full text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200"
                        >
                          <option value="Torn / missing pages">Torn / missing pages</option>
                          <option value="Water / liquid spillage">Water / liquid spillage</option>
                          <option value="Cover / spine broken">Cover / spine broken</option>
                          <option value="Heavy pen marks / writing">Heavy pen marks / writing</option>
                          <option value="Barcode / RFID tag damaged">Barcode / RFID tag damaged</option>
                          <option value="Other">Other damage (specify)</option>
                        </select>
                        {damageReason === 'Other' && (
                          <input
                            type="text"
                            placeholder="Specify damage..."
                            value={customDamageReason}
                            onChange={(e) => setCustomDamageReason(e.target.value)}
                            className="w-full mt-1 text-xs rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 p-2 text-slate-800 dark:text-slate-200"
                          />
                        )}
                      </div>

                      <p className="text-[11px] text-amber-700/90 dark:text-amber-300/80">
                        ℹ️ The physical copy will be marked as <strong className="font-bold">DAMAGED</strong> and quarantined from checkout.
                      </p>
                    </div>
                  )}

                  {/* Section 2: Transparent Financial Breakdown */}
                  <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2 shadow-inner">
                    <div className="flex items-center justify-between text-xs text-slate-400 pb-1.5 border-b border-white/10 font-bold uppercase tracking-wider">
                      <span>Charges Breakdown</span>
                      <span>Amount (INR)</span>
                    </div>

                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Current Overdue Late Fine:</span>
                      <span className="font-mono">₹{calculations.lateFine.toFixed(2)}</span>
                    </div>

                    {outcome === 'lost' && (
                      <div className="flex justify-between text-xs text-rose-300">
                        <span>Lost Book Charge:</span>
                        <span className="font-mono font-bold">₹{calculations.lostCharge.toFixed(2)}</span>
                      </div>
                    )}

                    {outcome === 'damaged' && (
                      <div className="flex justify-between text-xs text-amber-300">
                        <span>Damage Assessment Charge:</span>
                        <span className="font-mono font-bold">₹{calculations.damageCharge.toFixed(2)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Current Transaction Subtotal:</span>
                      <span className="font-mono font-bold text-white">₹{calculations.currentTransactionFine.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between text-xs text-amber-400 font-medium">
                      <span>Previous Outstanding (Other Loans):</span>
                      <span className="font-mono">₹{previousOutstanding.toFixed(2)}</span>
                    </div>

                    <div className="pt-2 border-t border-white/10 flex justify-between items-center text-sm font-bold">
                      <span className="text-white">Total Outstanding Balance:</span>
                      <span className="text-base font-mono font-extrabold text-amber-400">
                        ₹{calculations.totalOutstanding.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Section 3: Payment Settlement */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <CreditCard size={14} className="text-indigo-500" />
                        <span>Payment Collected Today (₹)</span>
                      </label>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                        calculations.paymentStatus === 'PAID'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                          : calculations.paymentStatus === 'PARTIALLY PAID'
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                          : calculations.paymentStatus === 'UNPAID'
                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                          : 'bg-slate-500/10 text-slate-500'
                      }`}>
                        {calculations.paymentStatus}
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={calculations.totalOutstanding.toFixed(2)}
                        value={paidAmount}
                        onChange={(e) => setPaidAmount(e.target.value)}
                        className="flex-1 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-bold text-slate-900 dark:text-white"
                        placeholder="0.00"
                      />

                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-800 dark:text-slate-200 font-medium"
                      >
                        <option value="cash">💵 Cash</option>
                        <option value="upi">📱 UPI / QR</option>
                        <option value="card">💳 Card</option>
                        <option value="wallet">👛 Wallet</option>
                        <option value="bank_transfer">🏦 Bank Transfer</option>
                      </select>
                    </div>

                    {/* Quick Payment Shortcut Chips */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-[11px] text-slate-400 mr-1">Quick:</span>
                      <button
                        type="button"
                        onClick={() => handleQuickPay(0)}
                        className="px-2 py-1 rounded-md text-[11px] font-bold bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 transition cursor-pointer"
                      >
                        Unpaid (₹0)
                      </button>
                      {calculations.currentTransactionFine > 0 && (
                        <button
                          type="button"
                          onClick={() => handleQuickPay(calculations.currentTransactionFine)}
                          className="px-2 py-1 rounded-md text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 transition cursor-pointer"
                        >
                          Current Fine (₹{calculations.currentTransactionFine.toFixed(2)})
                        </button>
                      )}
                      {calculations.totalOutstanding > 0 && (
                        <button
                          type="button"
                          onClick={() => handleQuickPay(calculations.totalOutstanding)}
                          className="px-2 py-1 rounded-md text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                        >
                          Full Settlement (₹{calculations.totalOutstanding.toFixed(2)})
                        </button>
                      )}
                    </div>

                    {/* Remaining Unpaid Balance Display */}
                    <div className="flex justify-between items-center text-xs p-2.5 rounded-lg bg-slate-100 dark:bg-slate-800/80">
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Remaining Unpaid Balance:</span>
                      <span className={`font-mono font-extrabold ${calculations.remainingBalance > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        ₹{calculations.remainingBalance.toFixed(2)}
                      </span>
                    </div>

                    {/* Remarks / Audit Note */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-500 block">
                        Staff Remarks / Notes (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Return inspected at counter, partial fine paid by member..."
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2 text-slate-800 dark:text-slate-200"
                      />
                    </div>
                  </div>

                  {/* Expandable Past Payment History Accordion */}
                  {paymentsHistory.length > 0 && (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden text-xs">
                      <button
                        type="button"
                        onClick={() => setShowHistory(!showHistory)}
                        className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-100 transition cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <History size={14} className="text-indigo-500" />
                          <span>Previous Payment Installments ({paymentsHistory.length})</span>
                        </span>
                        {showHistory ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>

                      {showHistory && (
                        <div className="p-3 bg-white dark:bg-slate-950 overflow-x-auto">
                          <table className="w-full text-left text-[11px]">
                            <thead>
                              <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800">
                                <th className="py-1">Date</th>
                                <th className="py-1">Amount</th>
                                <th className="py-1">Method</th>
                                <th className="py-1">Status</th>
                                <th className="py-1">Receipt</th>
                              </tr>
                            </thead>
                            <tbody>
                              {paymentsHistory.map((p, idx) => (
                                <tr key={p.id || idx} className="border-b border-slate-50 dark:border-slate-900">
                                  <td className="py-1 text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                                  <td className="py-1 font-bold text-slate-800 dark:text-slate-200">₹{parseFloat(p.amount).toFixed(2)}</td>
                                  <td className="py-1 uppercase text-slate-500">{p.paymentMethod || 'cash'}</td>
                                  <td className="py-1 font-bold text-emerald-600">{p.status}</td>
                                  <td className="py-1 font-mono text-[10px] text-slate-400">{p.receiptNumber || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* VIEW STEP 2: CONFIRMATION SUMMARY MODAL (Requirement 13) */}
          {viewStep === 'confirm' && (
            <div className="space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-bold text-sm">
                  <ShieldCheck size={18} className="text-emerald-500" />
                  <span>Confirm Transaction Summary</span>
                </div>

                <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Member</span>
                    <span className="font-bold text-slate-900 dark:text-white">{effectiveRecord.memberName || record.memberName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Book</span>
                    <span className="font-bold text-slate-900 dark:text-white truncate block">{effectiveRecord.bookTitle || record.bookTitle}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Barcode</span>
                    <code className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{record.barcode}</code>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Outcome</span>
                    <span className={`font-extrabold uppercase ${
                      outcome === 'returned' ? 'text-emerald-600' : outcome === 'damaged' ? 'text-amber-600' : 'text-rose-600'
                    }`}>
                      {outcome}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Due Date</span>
                    <span>{effectiveRecord.dueDate ? new Date(effectiveRecord.dueDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Return Date</span>
                    <span>{returnDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Overdue Days</span>
                    <span className="font-bold">{calculations.daysOverdue} Days</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Late Fine</span>
                    <span className="font-mono font-bold">₹{calculations.lateFine.toFixed(2)}</span>
                  </div>

                  {outcome === 'lost' && (
                    <div className="col-span-2 p-2 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300">
                      <span className="block text-[10px] uppercase font-bold">Lost Book Charge</span>
                      <span className="font-mono font-bold">₹{calculations.lostCharge.toFixed(2)}</span>
                    </div>
                  )}

                  {outcome === 'damaged' && (
                    <div className="col-span-2 p-2 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300">
                      <span className="block text-[10px] uppercase font-bold">Damage Charge ({damageSeverity})</span>
                      <span className="font-mono font-bold">₹{calculations.damageCharge.toFixed(2)}</span>
                    </div>
                  )}

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Previous Outstanding</span>
                    <span className="font-mono">₹{previousOutstanding.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Total Outstanding</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">₹{calculations.totalOutstanding.toFixed(2)}</span>
                  </div>

                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    <span className="text-[10px] uppercase font-bold block">Payment Today ({paymentMethod})</span>
                    <span className="font-mono font-bold text-sm">₹{calculations.paidToday.toFixed(2)}</span>
                  </div>

                  <div className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                    <span className="text-[10px] uppercase font-bold block">Remaining Unpaid</span>
                    <span className="font-mono font-bold text-sm">₹{calculations.remainingBalance.toFixed(2)}</span>
                  </div>

                  <div className="col-span-2 flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-slate-600 dark:text-slate-400">Final Payment Status:</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold uppercase ${
                      calculations.paymentStatus === 'PAID'
                        ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                        : calculations.paymentStatus === 'PARTIALLY PAID'
                        ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                        : calculations.paymentStatus === 'UNPAID'
                        ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                        : 'bg-slate-500/10 text-slate-500'
                    }`}>
                      {calculations.paymentStatus}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-5 py-4 border-t border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] flex items-center justify-between">
          <div>
            {viewStep === 'confirm' ? (
              <button
                type="button"
                onClick={() => setViewStep('form')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                ← Back to Edit
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {transactionType === 'renew' ? (
              <button
                type="button"
                onClick={handleRenewSubmit}
                disabled={isProcessing}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-500/20 transition cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw size={14} />
                <span>{isProcessing ? 'Renewing...' : 'Confirm Loan Renewal'}</span>
              </button>
            ) : viewStep === 'form' ? (
              <button
                type="button"
                onClick={() => setViewStep('confirm')}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-500/20 transition cursor-pointer flex items-center gap-1.5"
              >
                <span>Review Summary</span>
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmSubmit}
                disabled={isProcessing}
                className={`px-6 py-2.5 rounded-xl text-xs font-bold text-white shadow-md transition cursor-pointer flex items-center gap-1.5 ${
                  outcome === 'damaged'
                    ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-500/20'
                    : outcome === 'lost'
                    ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-500/20'
                    : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20'
                }`}
              >
                <CheckCircle2 size={14} />
                <span>{isProcessing ? 'Processing Transaction...' : `Confirm Return (${outcome.toUpperCase()})`}</span>
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
