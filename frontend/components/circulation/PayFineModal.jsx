import React, { useState, useEffect } from 'react';
import { X, IndianRupee, History, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import { api } from '../../lib/api';

/**
 * PayFineModal
 * Single Responsibility: Dedicated modal for recording fine payment installments and showing payment history.
 */
export default function PayFineModal({
  payingFineId,
  loanRecord,
  onClose,
  onSubmit,
  isProcessing = false
}) {
  const totalFinePaise = Math.round(parseFloat(loanRecord?.fineAmount || loanRecord?.accruedFine || 0) * 100);
  const previouslyPaidPaise = Math.round(parseFloat(loanRecord?.finePaid || 0) * 100);
  const waivedPaise = Math.round(parseFloat(loanRecord?.waivedAmount || 0) * 100);
  const outstandingPaise = Math.max(0, totalFinePaise - previouslyPaidPaise - waivedPaise);

  const totalFine = totalFinePaise / 100;
  const previouslyPaid = previouslyPaidPaise / 100;
  const waived = waivedPaise / 100;
  const currentOutstanding = outstandingPaise / 100;

  const [amount, setAmount] = useState(() => currentOutstanding > 0 ? currentOutstanding.toFixed(2) : '50.00');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [payments, setPayments] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  useEffect(() => {
    if (currentOutstanding > 0) {
      setAmount(currentOutstanding.toFixed(2));
    }
  }, [payingFineId, currentOutstanding]);

  useEffect(() => {
    if (!payingFineId) return;
    let isMounted = true;
    setIsLoadingHistory(true);

    api.get(`/circulation/${payingFineId}/payments`)
      .then((res) => {
        if (isMounted) setPayments(Array.isArray(res) ? res : []);
      })
      .catch(() => {
        if (isMounted) setPayments([]);
      })
      .finally(() => {
        if (isMounted) setIsLoadingHistory(false);
      });

    return () => { isMounted = false; };
  }, [payingFineId]);

  if (!payingFineId) return null;

  const enteredAmountPaise = Math.round(parseFloat(amount || 0) * 100);
  const enteredAmount = Math.max(0, enteredAmountPaise / 100);
  const newPaidTotalPaise = previouslyPaidPaise + Math.min(enteredAmountPaise, outstandingPaise);
  const newPaidTotal = newPaidTotalPaise / 100;
  const newRemainingBalancePaise = Math.max(0, outstandingPaise - enteredAmountPaise);
  const newRemainingBalance = newRemainingBalancePaise / 100;

  let projectedStatus = 'PAID';
  if (newRemainingBalancePaise > 0) {
    projectedStatus = newPaidTotalPaise > 0 ? 'PARTIALLY PAID' : 'UNPAID';
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (enteredAmountPaise <= 0 || enteredAmountPaise > outstandingPaise) return;
    onSubmit({
      circulationId: payingFineId,
      amount: enteredAmount,
      paymentMethod,
      notes
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md flex items-center justify-center z-50 p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02] flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
              <IndianRupee size={16} />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Collect Fine Payment</h3>
              <p className="text-[11px] text-slate-500">Record fine settlement installment</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto custom-scrollbar flex-1 space-y-4 text-xs">
          
          {/* Balance Overview Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex justify-between text-slate-500">
              <span>Total Fine Assessed:</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">₹{totalFine.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Previously Paid:</span>
              <span className="font-mono font-bold text-emerald-600">₹{previouslyPaid.toFixed(2)}</span>
            </div>
            {waived > 0 && (
              <div className="flex justify-between text-slate-500">
                <span>Waived Amount:</span>
                <span className="font-mono font-bold text-purple-600">₹{waived.toFixed(2)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 flex justify-between font-bold text-slate-900 dark:text-white">
              <span>Current Outstanding:</span>
              <span className="font-mono font-extrabold text-rose-600 dark:text-rose-400">₹{currentOutstanding.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Input */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 dark:text-slate-300 flex justify-between">
              <span>Additional Payment Amount (₹)</span>
              <span className="text-[10px] text-slate-400">Max ₹{currentOutstanding.toFixed(2)}</span>
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.01"
                min="0.01"
                max={currentOutstanding.toFixed(2)}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex-1 text-sm font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-slate-900 dark:text-white"
                required
              />
              <button
                type="button"
                onClick={() => setAmount(currentOutstanding.toFixed(2))}
                className="px-3 py-2 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900 transition cursor-pointer"
              >
                Pay Full
              </button>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-1">
            <label className="font-bold text-slate-700 dark:text-slate-300">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-slate-800 dark:text-slate-200"
            >
              <option value="cash">💵 Cash</option>
              <option value="upi">📱 UPI / QR</option>
              <option value="card">💳 Card</option>
              <option value="wallet">👛 Member Wallet</option>
              <option value="bank_transfer">🏦 Bank Transfer</option>
            </select>
          </div>

          {/* Calculated Result Preview */}
          <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 space-y-1">
            <div className="flex justify-between text-indigo-900 dark:text-indigo-200">
              <span>New Remaining Balance:</span>
              <span className="font-mono font-bold">₹{newRemainingBalance.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-indigo-900 dark:text-indigo-200 pt-1 border-t border-indigo-200/60 dark:border-indigo-800/40">
              <span>Updated Payment Status:</span>
              <span className="font-extrabold uppercase text-[11px] px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                {projectedStatus}
              </span>
            </div>
          </div>

          {/* Past Payments History */}
          {payments.length > 0 && (
            <div className="space-y-1 pt-1">
              <span className="font-bold text-slate-500 flex items-center gap-1">
                <History size={13} />
                <span>Payment Installment History</span>
              </span>
              <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-500">
                    <tr>
                      <th className="p-1.5">Date</th>
                      <th className="p-1.5">Amount</th>
                      <th className="p-1.5">Method</th>
                      <th className="p-1.5">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100 dark:border-slate-800/60">
                        <td className="p-1.5 text-slate-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                        <td className="p-1.5 font-mono font-bold">₹{parseFloat(p.amount).toFixed(2)}</td>
                        <td className="p-1.5 uppercase text-slate-500">{p.paymentMethod || 'cash'}</td>
                        <td className="p-1.5 font-bold text-emerald-600">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1">
            <label className="font-bold text-slate-500">
              Staff Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Counter collection..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2 text-slate-800 dark:text-slate-200"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing || enteredAmount <= 0}
              className="px-5 py-2 rounded-xl font-bold text-white bg-purple-600 hover:bg-purple-500 shadow-md shadow-purple-500/20 transition cursor-pointer"
            >
              {isProcessing ? 'Recording...' : `Record Payment (₹${enteredAmount.toFixed(2)})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
