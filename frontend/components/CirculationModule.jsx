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
  IndianRupee,
  X,
  UserCheck,
  Sparkles
} from 'lucide-react';
import { api } from '../lib/api';
import { useBranch } from '../context/BranchContext';
import ActiveLoansTable from './circulation/ActiveLoansTable';
import OverdueLoansTable from './circulation/OverdueLoansTable';
import HoldReservationsTable from './circulation/HoldReservationsTable';
import IssueBookKiosk from './circulation/IssueBookKiosk';
import PayFineModal from './circulation/PayFineModal';
import ThermalReceiptModal from './circulation/ThermalReceiptModal';
import ReturnTransactionModal from './circulation/ReturnTransactionModal';
import AssessFineModal from './circulation/AssessFineModal';
import WaiveFineModal from './circulation/WaiveFineModal';
import KpiCard from './ui/KpiCard';

export default function CirculationModule({ circulation = [], refetchCirculation, refetchBooks, books = [], members = [], activeTenant, activeTenantTier, activeRole, initialSubTab = 'active' }) {
  const { activeBranchId } = useBranch();
  const [localBooks, setLocalBooks] = useState(Array.isArray(books) ? books : (books?.data || []));
  const [localMembers, setLocalMembers] = useState(Array.isArray(members) ? members : (members?.data || []));
  const memberList = localMembers;
  const [activeSubTab, setActiveSubTab] = useState(initialSubTab);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [notifSuccess, setNotifSuccess] = useState('');

  const [selectedCopyId, setSelectedCopyId] = useState('');
  const [selectedRfid, setSelectedRfid] = useState('');
  const [scanBarcode, setScanBarcode] = useState('');
  const [scanMemberId, setScanMemberId] = useState(memberList[0]?.id || '');
  const [borrowDays, setBorrowDays] = useState(14);
  const [holidayAware, setHolidayAware] = useState(true);

  const [payingFineId, setPayingFineId] = useState(null);
  const [payingRecord, setPayingRecord] = useState(null);

  const [returningRecord, setReturningRecord] = useState(null);
  const [assessingFineRecord, setAssessingFineRecord] = useState(null);
  const [waivingFineRecord, setWaivingFineRecord] = useState(null);
  const [isProcessingAction, setIsProcessingAction] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [localCirculation, setLocalCirculation] = useState(Array.isArray(circulation) ? circulation : (circulation?.data || []));
  const [isLoading, setIsLoading] = useState(!circulation || (Array.isArray(circulation) && circulation.length === 0));

  React.useEffect(() => {
    if (Array.isArray(circulation) && circulation.length > 0) {
      setLocalCirculation(circulation);
      setIsLoading(false);
    }
  }, [circulation]);

  React.useEffect(() => {
    if (Array.isArray(books) && books.length > 0) {
      setLocalBooks(books);
    } else {
      api.get('/books').then(res => {
        setLocalBooks(Array.isArray(res) ? res : (res?.data || []));
      }).catch(() => {});
    }
  }, [books]);

  React.useEffect(() => {
    if (Array.isArray(members) && members.length > 0) {
      setLocalMembers(members);
      setScanMemberId(prev => (!prev && members[0]?.id ? members[0].id : prev));
    } else {
      api.get('/members').then(res => {
        const m = Array.isArray(res) ? res : (res?.data || []);
        setLocalMembers(m);
        setScanMemberId(prev => (!prev && m[0]?.id ? m[0].id : prev));
      }).catch(() => {});
    }
  }, [members]);

  const tenantCirculation = localCirculation;
  const overdueCirculation = tenantCirculation.filter(item => item.status === 'overdue' || (item.dueDate && new Date(item.dueDate) < new Date() && item.status === 'issued'));

  const fetchReservations = async () => {
    setLoadingReservations(true);
    try {
      const res = await api.get('/reservations');
      setReservations(Array.isArray(res) ? res : []);
    } catch {
      setReservations([]);
    } finally {
      setLoadingReservations(false);
    }
  };

  const loadCirculationData = React.useCallback(async () => {
    try {
      const res = await api.get('/circulation');
      const data = Array.isArray(res) ? res : (res?.data || []);
      setLocalCirculation(data);
    } catch (err) {
      console.warn('Failed to load circulation directly:', err.message);
    } finally {
      setIsLoading(false);
    }
    if (typeof refetchCirculation === 'function') await refetchCirculation();
  }, [refetchCirculation]);

  React.useEffect(() => {
    loadCirculationData();
    if (activeSubTab === 'reservations') {
      fetchReservations();
    }
  }, [activeBranchId, activeSubTab, loadCirculationData]);

  const calculateSmartDueDate = (days) => {
    let date = new Date();
    date.setDate(date.getDate() + days);
    if (holidayAware && date.getDay() === 0) {
      date.setDate(date.getDate() + 1);
    }
    return date.toISOString().split('T')[0];
  };

  const handleIssueBook = async (e) => {
    if (e) e.preventDefault();
    const barcodeToIssue = (scanBarcode || '').trim();
    if ((!barcodeToIssue && !selectedCopyId) || !scanMemberId || isSaving) return;
    setSaveError('');
    setIsSaving(true);
    try {
      const res = await api.post('/circulation/issue', {
        copyId: selectedCopyId || undefined,
        barcode: barcodeToIssue || undefined,
        rfidTag: selectedRfid || undefined,
        memberId: scanMemberId,
        borrowDays,
        holidayAware,
        branchId: activeBranchId || undefined
      });
      await Promise.all([refetchCirculation?.(), refetchBooks?.(), loadCirculationData()]);

      const memberObj = memberList.find((m) => String(m.id) === String(scanMemberId));
      let bookObj = null;
      if (selectedCopyId) {
        bookObj = (localBooks || books).find(b => b.copies && b.copies.some(c => c.id === selectedCopyId));
      }
      if (!bookObj && barcodeToIssue) {
        bookObj = (localBooks || books).find(
          (b) =>
            b.isbn === barcodeToIssue ||
            (b.copies && b.copies.some((c) => c.barcode === barcodeToIssue))
        );
      }

      setSelectedReceipt({
        receiptNo: 'RCP-' + Math.floor(100000 + Math.random() * 900000),
        type: 'ISSUE',
        bookTitle: res?.bookTitle || bookObj?.title || `Item (${barcodeToIssue || selectedCopyId})`,
        memberName: res?.memberName || memberObj?.name || memberObj?.fullName || 'Library Member',
        barcode: res?.barcode || barcodeToIssue,
        rfidTag: res?.rfidTag || selectedRfid || '',
        transactionDate: new Date().toLocaleDateString(),
        dueDate: res?.dueDate || calculateSmartDueDate(borrowDays),
        tenantName: activeTenant?.name || 'LIBRARICORE'
      });

      setScanBarcode('');
      setSelectedCopyId('');
      setSelectedRfid('');
      setActiveSubTab('active');
    } catch (err) {
      setSaveError(err.message || 'Failed to issue book');
    } finally {
      setIsSaving(false);
    }
  };

  const handleApproveReservation = async (id) => {
    try {
      await api.post(`/reservations/${id}/approve`, {});
      fetchReservations();
    } catch (err) {
      setSaveError(err.message || 'Failed to approve reservation');
    }
  };

  const handleReadyReservation = async (id) => {
    try {
      await api.post(`/reservations/${id}/ready`, {});
      setNotifSuccess('Hold marked ready and member notified!');
      setTimeout(() => setNotifSuccess(''), 3000);
      fetchReservations();
    } catch (err) {
      setSaveError(err.message || 'Failed to mark reservation ready');
    }
  };

  const handleFulfillReservation = async (id) => {
    try {
      await api.post(`/reservations/${id}/fulfill`, {});
      fetchReservations();
    } catch (err) {
      setSaveError(err.message || 'Failed to fulfill reservation');
    }
  };

  const handleCancelReservation = async (id) => {
    try {
      await api.post(`/reservations/${id}/reject`, {});
      fetchReservations();
    } catch (err) {
      setSaveError(err.message || 'Failed to cancel reservation');
    }
  };

  const handleSendReminder = async (item) => {
    try {
      await api.post('/notifications/overdue-reminder', { circulationId: item.id, memberId: item.memberId });
      setNotifSuccess(`Overdue reminder sent to ${item.memberName}!`);
      setTimeout(() => setNotifSuccess(''), 3000);
    } catch (err) {
      setSaveError(err.message || 'Failed to send reminder');
    }
  };

  // Unified Return Transaction Handler
  const handleProcessUnifiedReturn = async (payload) => {
    setSaveError('');
    setIsProcessingAction(true);
    try {
      const result = await api.post(`/circulation/${payload.circulationId}/return-transaction`, {
        outcome: payload.outcome,
        returnDate: payload.returnDate,
        damageSeverity: payload.damageSeverity,
        damageReason: payload.damageReason,
        damageFine: payload.damageFine,
        replacementCharge: payload.replacementCharge,
        remarks: payload.remarks,
        paidAmount: payload.paidAmount,
        paymentMethod: payload.paymentMethod,
        returnBranchId: activeBranchId || undefined
      });

      await Promise.all([refetchCirculation?.(), refetchBooks?.(), loadCirculationData()]);
      setReturningRecord(null);

      setSelectedReceipt({
        receiptNo: result.breakdown?.receiptNumber || ('RCP-' + Math.floor(100000 + Math.random() * 900000)),
        type: payload.outcome === 'damaged' ? 'RETURN (DAMAGED)' : payload.outcome === 'lost' ? 'RETURN (LOST)' : 'RETURN',
        bookTitle: result.bookTitle || returningRecord?.bookTitle,
        memberName: result.memberName || returningRecord?.memberName,
        barcode: returningRecord?.barcode || '',
        transactionDate: new Date().toLocaleDateString(),
        returnedAt: payload.returnDate ? new Date(payload.returnDate).toLocaleDateString() : new Date().toLocaleDateString(),
        finePaid: parseFloat(result.breakdown?.paidToday || 0),
        accruedFine: parseFloat(result.breakdown?.currentTransactionFine || 0),
        totalOutstanding: parseFloat(result.breakdown?.totalOutstanding || 0),
        remainingBalance: parseFloat(result.breakdown?.totalRemainingBalance || 0),
        paymentStatus: result.breakdown?.paymentStatus || 'PAID',
        tenantName: activeTenant?.name || 'LIBRARICORE'
      });

      if (result.readyReservationId) {
        setNotifSuccess(`Book returned! Copy was automatically allocated to a waiting hold reservation.`);
        setTimeout(() => setNotifSuccess(''), 5000);
      } else {
        const label = payload.outcome === 'damaged' ? 'as DAMAGED' : payload.outcome === 'lost' ? 'as LOST' : 'successfully';
        setNotifSuccess(`Book copy #${returningRecord?.barcode} processed ${label}.`);
        setTimeout(() => setNotifSuccess(''), 4000);
      }
    } catch (err) {
      setSaveError(err.message || 'Failed to process return transaction');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleProcessAssessFine = async (payload) => {
    setSaveError('');
    setIsProcessingAction(true);
    try {
      await api.post(`/circulation/${payload.circulationId}/assess-fine`, {
        fineAmount: payload.fineAmount,
        fineType: payload.fineType,
        reason: payload.reason,
        remarks: payload.remarks
      });
      await Promise.all([refetchCirculation?.(), loadCirculationData()]);
      setAssessingFineRecord(null);
      setNotifSuccess(`Fine of ₹${payload.fineAmount.toFixed(2)} (${payload.reason}) successfully assessed.`);
      setTimeout(() => setNotifSuccess(''), 4000);
    } catch (err) {
      setSaveError(err.message || 'Failed to assess fine');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleProcessWaiveFine = async (payload) => {
    setSaveError('');
    setIsProcessingAction(true);
    try {
      await api.post(`/circulation/${payload.circulationId}/waive-fine`, {
        amount: payload.amount,
        remarks: payload.remarks
      });
      await Promise.all([refetchCirculation?.(), loadCirculationData()]);
      setWaivingFineRecord(null);
      setNotifSuccess(`Fine amount of ₹${payload.amount.toFixed(2)} successfully waived.`);
      setTimeout(() => setNotifSuccess(''), 4000);
    } catch (err) {
      setSaveError(err.message || 'Failed to waive fine');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const handleRenewBook = async ({ id, borrowDays: days }) => {
    setSaveError('');
    try {
      await api.post(`/circulation/${id}/renew`, { borrowDays: days || borrowDays });
      await Promise.all([refetchCirculation?.(), loadCirculationData()]);
      setNotifSuccess('Book loan successfully renewed!');
      setTimeout(() => setNotifSuccess(''), 3000);
    } catch (err) {
      setSaveError(err.message || 'Failed to renew book');
    }
  };

  const handlePayFineSubmit = async ({ circulationId, amount, paymentMethod, notes }) => {
    setSaveError('');
    setIsProcessingAction(true);
    try {
      const res = await api.post(`/circulation/${circulationId}/pay-fine`, {
        amount,
        paymentMethod,
        notes
      });
      await Promise.all([refetchCirculation?.(), loadCirculationData()]);
      setPayingFineId(null);
      setPayingRecord(null);
      setNotifSuccess(`Payment of ₹${parseFloat(amount).toFixed(2)} recorded successfully.`);
      setTimeout(() => setNotifSuccess(''), 4000);
    } catch (err) {
      setSaveError(err.message || 'Failed to record fine payment');
    } finally {
      setIsProcessingAction(false);
    }
  };

  const openPayFineModal = (id) => {
    const item = tenantCirculation.find(c => c.id === id);
    setPayingRecord(item || null);
    setPayingFineId(id);
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#111a30] p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Circulation & Issue Desk</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Unified return transaction desk, holiday-aware smart due dates, overdue triage, holds & fine settlements
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button 
            className={`btn text-xs rounded-lg ${activeSubTab === 'active' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveSubTab('active')}
          >
            Active Loans ({tenantCirculation.length})
          </button>
          <button 
            className={`btn text-xs rounded-lg ${activeSubTab === 'overdue' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveSubTab('overdue')}
          >
            Overdue ({overdueCirculation.length})
          </button>
          <button 
            className={`btn text-xs rounded-lg ${activeSubTab === 'reservations' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveSubTab('reservations')}
          >
            Holds & Reservations
          </button>
          <button 
            className={`btn text-xs rounded-lg ${activeSubTab === 'issue' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setActiveSubTab('issue')}
          >
            <Barcode size={14} /> Issue Book
          </button>
        </div>
      </div>

      {/* Circulation Metric Quick Pulse */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <KpiCard
          label="Active Loans"
          value={tenantCirculation.length}
          subtitle="Currently circulating"
          icon={RefreshCw}
          color="text-indigo-500"
          onClick={() => setActiveSubTab('active')}
        />
        <KpiCard
          label="Overdue Copies"
          value={overdueCirculation.length}
          subtitle="Requires attention"
          highlight={Boolean(overdueCirculation.length > 0)}
          badge={overdueCirculation.length > 0 ? `${overdueCirculation.length} Urgent` : 'All Clear'}
          badgeColor={overdueCirculation.length > 0 ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20' : 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'}
          icon={Clock}
          color="text-rose-500"
          onClick={() => setActiveSubTab('overdue')}
        />
        <KpiCard
          label="Pending Holds"
          value={reservations.length}
          subtitle="Member reservation queue"
          icon={Receipt}
          color="text-amber-500"
          onClick={() => setActiveSubTab('reservations')}
        />
        <KpiCard
          label="Registered Members"
          value={memberList.length}
          subtitle="Active eligible borrowers"
          icon={UserCheck}
          color="text-cyan-500"
        />
      </div>

      {notifSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2 font-bold animate-in fade-in">
          <CheckCircle2 size={16} /> {notifSuccess}
        </div>
      )}

      {saveError && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
          {saveError}
        </div>
      )}

      {/* Overdue Loans Sub-tab */}
      {activeSubTab === 'overdue' && (
        <OverdueLoansTable
          overdueLoans={overdueCirculation}
          isLoading={isLoading}
          onSendReminder={handleSendReminder}
          onReturn={(item) => setReturningRecord(item)}
          onAssessFine={(item) => setAssessingFineRecord(item)}
          onPayFine={openPayFineModal}
          onWaiveFine={(item) => setWaivingFineRecord(item)}
        />
      )}

      {/* Hold Queue & Reservations Sub-tab */}
      {activeSubTab === 'reservations' && (
        <HoldReservationsTable
          reservations={reservations}
          loading={loadingReservations}
          onRefresh={fetchReservations}
          onApprove={handleApproveReservation}
          onReady={handleReadyReservation}
          onFulfill={handleFulfillReservation}
          onCancel={handleCancelReservation}
        />
      )}

      {/* Active Loans Sub-tab */}
      {activeSubTab === 'active' && (
        <ActiveLoansTable
          loans={tenantCirculation}
          isLoading={isLoading}
          onReturn={(item) => setReturningRecord(item)}
          onAssessFine={(item) => setAssessingFineRecord(item)}
          onRenew={handleRenewBook}
          onPayFine={openPayFineModal}
          onWaiveFine={(item) => setWaivingFineRecord(item)}
        />
      )}

      {/* Issue Book Kiosk Form */}
      {activeSubTab === 'issue' && (
        <IssueBookKiosk
          books={localBooks}
          selectedCopyId={selectedCopyId}
          setSelectedCopyId={setSelectedCopyId}
          selectedRfid={selectedRfid}
          setSelectedRfid={setSelectedRfid}
          scanBarcode={scanBarcode}
          setScanBarcode={setScanBarcode}
          scanMemberId={scanMemberId}
          setScanMemberId={setScanMemberId}
          memberList={memberList}
          borrowDays={borrowDays}
          setBorrowDays={setBorrowDays}
          holidayAware={holidayAware}
          setHolidayAware={setHolidayAware}
          dueDateCalculated={calculateSmartDueDate(borrowDays)}
          isSaving={isSaving}
          onSubmit={handleIssueBook}
          activeTenantTier={activeTenant?.tier || activeTenantTier || 'basic'}
          activeBranchId={activeBranchId}
        />
      )}

      {/* Unified Return Transaction Modal */}
      <ReturnTransactionModal
        record={returningRecord}
        onClose={() => setReturningRecord(null)}
        onComplete={handleProcessUnifiedReturn}
        onRenew={handleRenewBook}
        isProcessing={isProcessingAction}
      />

      {/* Assess / Mark Fine Modal */}
      <AssessFineModal
        record={assessingFineRecord}
        onClose={() => setAssessingFineRecord(null)}
        onSubmit={handleProcessAssessFine}
        isProcessing={isProcessingAction}
      />

      {/* Waive Fine Modal */}
      <WaiveFineModal
        record={waivingFineRecord}
        onClose={() => setWaivingFineRecord(null)}
        onSubmit={handleProcessWaiveFine}
        isProcessing={isProcessingAction}
      />

      {/* Pay Fine Modal (For subsequent installment collections) */}
      <PayFineModal
        payingFineId={payingFineId}
        loanRecord={payingRecord}
        onClose={() => {
          setPayingFineId(null);
          setPayingRecord(null);
        }}
        onSubmit={handlePayFineSubmit}
        isProcessing={isProcessingAction}
      />

      {/* Thermal Receipt Modal */}
      <ThermalReceiptModal
        selectedReceipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}
