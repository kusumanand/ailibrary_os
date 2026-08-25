'use client';
import React, { useState } from 'react';
import { 
  Barcode, 
  Calendar, 
  Receipt, 
  Printer,
  CheckCircle2,
  RefreshCw,
  Clock,
  DollarSign,
  X,
  UserCheck,
  Sparkles
} from 'lucide-react';
import { api } from '../lib/api';

export default function CirculationModule({ circulation = [], refetchCirculation, refetchBooks, books = [], members = [], activeTenant }) {
  const [activeSubTab, setActiveSubTab] = useState('active');
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const [scanBarcode, setScanBarcode] = useState('');
  const [scanMemberId, setScanMemberId] = useState(members[0]?.id || '');
  const [borrowDays, setBorrowDays] = useState(14);
  const [holidayAware, setHolidayAware] = useState(true);

  const [payingFineId, setPayingFineId] = useState(null);
  const [partialPayment, setPartialPayment] = useState('10.00');

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const tenantCirculation = circulation;

  const calculateSmartDueDate = (days) => {
    let date = new Date();
    date.setDate(date.getDate() + days);
    if (holidayAware && date.getDay() === 0) {
      date.setDate(date.getDate() + 1);
    }
    return date.toISOString().split('T')[0];
  };

  const handleIssueBook = async (e) => {
    e.preventDefault();
    setSaveError('');
    setIsSaving(true);
    try {
      await api.post('/circulation/issue', {
        barcode: scanBarcode,
        memberId: scanMemberId,
        borrowDays,
        holidayAware
      });
      await Promise.all([refetchCirculation(), refetchBooks()]);
      setActiveSubTab('active');
    } catch (err) {
      setSaveError(err.message || 'Failed to issue book');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReturnBook = async (record) => {
    setSaveError('');
    try {
      const result = await api.post(`/circulation/${record.id}/return`, {});
      await Promise.all([refetchCirculation(), refetchBooks()]);

      setSelectedReceipt({
        receiptNo: 'RCP-' + Math.floor(100000 + Math.random() * 900000),
        bookTitle: result.bookTitle || record.bookTitle,
        memberName: result.memberName || record.memberName,
        returnedAt: new Date().toLocaleDateString(),
        finePaid: parseFloat(result.accruedFine || 0),
        tenantName: activeTenant?.name || 'AI Library OS'
      });
    } catch (err) {
      setSaveError(err.message || 'Failed to return book');
    }
  };

  const handleRenewBook = async (record) => {
    setSaveError('');
    try {
      await api.post(`/circulation/${record.id}/renew`, { borrowDays });
      await refetchCirculation();
    } catch (err) {
      setSaveError(err.message || 'Failed to renew book');
    }
  };

  const handlePayPartialFine = async (recordId) => {
    setSaveError('');
    try {
      await api.post(`/circulation/${recordId}/pay-fine`, { amount: parseFloat(partialPayment) });
      await refetchCirculation();
      setPayingFineId(null);
    } catch (err) {
      setSaveError(err.message || 'Failed to record fine payment');
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Circulation & Issue Kiosk</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Barcode checkout, holiday-aware due date calculation, returns & fine settlements
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button 
            className={`btn text-xs rounded-xl ${activeSubTab === 'active' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveSubTab('active')}
          >
            Active Circulation ({tenantCirculation.length})
          </button>
          <button 
            className={`btn text-xs rounded-xl ${activeSubTab === 'issue' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveSubTab('issue')}
          >
            <Barcode size={15} /> Issue Book Kiosk
          </button>
        </div>
      </div>

      {saveError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
          {saveError}
        </div>
      )}

      {activeSubTab === 'active' && (
        <div className="glass-card p-6">
          <div className="overflow-x-auto min-w-0">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Issued Book Title</th>
                  <th>Barcode</th>
                  <th>Member Name</th>
                  <th>Issue Date</th>
                  <th>Smart Due Date</th>
                  <th>Fine Balance</th>
                  <th>Status</th>
                  <th className="text-right">Kiosk Actions</th>
                </tr>
              </thead>
              <tbody>
                {tenantCirculation.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                      No active loan records currently logged.
                    </td>
                  </tr>
                ) : (
                  tenantCirculation.map((item) => (
                    <tr key={item.id}>
                      <td className="font-bold text-slate-900 dark:text-white max-w-[200px] truncate">{item.bookTitle}</td>
                      <td>
                        <code className="font-mono text-[11px] bg-slate-100 dark:bg-white/5 px-2 py-0.5 rounded border border-slate-200 dark:border-white/10 whitespace-nowrap">
                          {item.barcode}
                        </code>
                      </td>
                      <td className="whitespace-nowrap">{item.memberName}</td>
                      <td className="text-slate-500 text-xs whitespace-nowrap">{item.issueDate ? new Date(item.issueDate).toLocaleDateString() : ''}</td>
                      <td>
                        <span className={`flex items-center gap-1 font-semibold text-xs whitespace-nowrap ${item.status === 'overdue' ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          <Calendar size={14} className="shrink-0" /> {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : ''}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        {parseFloat(item.accruedFine) > 0 ? (
                          <span className="text-rose-500 font-extrabold text-xs">${parseFloat(item.accruedFine).toFixed(2)}</span>
                        ) : (
                          <span className="text-slate-400 text-xs">$0.00</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${item.status === 'overdue' ? 'badge-danger' : item.status === 'returned' ? 'badge-basic' : 'badge-standard'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {item.status !== 'returned' && (
                            <button className="btn btn-emerald text-xs px-2.5 py-1 rounded-lg" onClick={() => handleReturnBook(item)}>
                              Return
                            </button>
                          )}
                          {item.status !== 'returned' && (
                            <button className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg" onClick={() => handleRenewBook(item)}>
                              Renew
                            </button>
                          )}
                          {parseFloat(item.accruedFine) > 0 && (
                            <button className="btn btn-secondary text-xs px-2.5 py-1 rounded-lg text-amber-600 dark:text-amber-400" onClick={() => setPayingFineId(item.id)}>
                              Pay Fine
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Kiosk Form */}
      {activeSubTab === 'issue' && (
        <div className="glass-card max-w-xl mx-auto p-6 sm:p-8 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl">
          <div className="flex items-center gap-3 mb-6 border-b border-slate-200 dark:border-white/10 pb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
              <Barcode size={22} />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Issue Book Kiosk</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Scan book barcode & bind to member</p>
            </div>
          </div>

          <form onSubmit={handleIssueBook} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Book Barcode / RFID Tag</label>
              <input
                className="input-field font-mono"
                value={scanBarcode}
                onChange={(e) => setScanBarcode(e.target.value)}
                placeholder="BAR-9780134685991-01"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Select Member</label>
              <select className="input-field" value={scanMemberId} onChange={(e) => setScanMemberId(e.target.value)} required>
                <option value="" disabled>Select a registered member...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.membershipPlan || 'Standard'})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Borrow Duration (Days)</label>
                <input type="number" className="input-field" value={borrowDays} onChange={(e) => setBorrowDays(parseInt(e.target.value))} />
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
              <strong className="font-mono text-sm">{calculateSmartDueDate(borrowDays)}</strong>
            </div>

            <button type="submit" className="btn btn-primary w-full py-3 text-xs rounded-xl" disabled={isSaving}>
              {isSaving ? 'Processing Loan...' : 'Confirm & Issue Book Loan'}
            </button>
          </form>
        </div>
      )}

      {/* Pay Fine Modal */}
      {payingFineId && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="glass-card w-[360px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Record Fine Payment</h3>
              <button className="btn btn-secondary text-xs p-1.5 rounded-lg shrink-0" onClick={() => setPayingFineId(null)}>
                <X size={16} />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Payment Amount ($)</label>
              <input
                type="number"
                step="1.00"
                className="input-field font-mono"
                value={partialPayment}
                onChange={(e) => setPartialPayment(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button className="btn btn-secondary text-xs rounded-xl" onClick={() => setPayingFineId(null)}>Cancel</button>
              <button className="btn btn-emerald text-xs rounded-xl" onClick={() => handlePayPartialFine(payingFineId)}>Confirm Settlement</button>
            </div>
          </div>
        </div>
      )}

      {/* Thermal Receipt Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="glass-card w-[360px] max-w-full max-h-[90vh] overflow-y-auto p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-2xl space-y-4 font-mono text-xs">
            <div className="text-center border-b border-dashed border-slate-300 dark:border-white/20 pb-4">
              <Receipt size={32} className="text-indigo-500 mx-auto mb-1" />
              <div className="font-extrabold text-sm text-slate-900 dark:text-white">{selectedReceipt.tenantName}</div>
              <div className="text-[10px] text-slate-400">Circulation Return Receipt</div>
            </div>

            <div className="space-y-1.5 text-slate-700 dark:text-slate-300">
              <div className="flex justify-between"><span>Receipt #:</span><strong>{selectedReceipt.receiptNo}</strong></div>
              <div className="flex justify-between"><span>Member:</span><strong>{selectedReceipt.memberName}</strong></div>
              <div className="flex justify-between"><span>Book Title:</span><strong className="truncate max-w-[160px]">{selectedReceipt.bookTitle}</strong></div>
              <div className="flex justify-between"><span>Return Date:</span><strong>{selectedReceipt.returnedAt}</strong></div>
              <div className="flex justify-between pt-1 border-t border-dashed border-slate-200 dark:border-white/10">
                <span>Fine Collected:</span>
                <strong className="text-emerald-600 dark:text-emerald-400">${selectedReceipt.finePaid.toFixed(2)}</strong>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button className="btn btn-secondary text-xs flex-1 rounded-xl" onClick={() => setSelectedReceipt(null)}>Close</button>
              <button className="btn btn-emerald text-xs flex-1 rounded-xl" onClick={() => alert('Printing thermal receipt...')}>
                <Printer size={14} /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
