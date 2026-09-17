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
import { useBranch } from '../context/BranchContext';
import ActiveLoansTable from './circulation/ActiveLoansTable';
import OverdueLoansTable from './circulation/OverdueLoansTable';
import HoldReservationsTable from './circulation/HoldReservationsTable';
import IssueBookKiosk from './circulation/IssueBookKiosk';
import PayFineModal from './circulation/PayFineModal';
import ThermalReceiptModal from './circulation/ThermalReceiptModal';
import KpiCard from './ui/KpiCard';

export default function CirculationModule({ circulation = [], refetchCirculation, refetchBooks, books = [], members = [], activeTenant, activeTenantTier, activeRole, initialSubTab = 'active' }) {
  const { activeBranchId } = useBranch();
  const memberList = Array.isArray(members) ? members : (members?.data || []);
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
  const [partialPayment, setPartialPayment] = useState('10.00');

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const tenantCirculation = circulation;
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

  React.useEffect(() => {
    if (typeof refetchCirculation === 'function') refetchCirculation();
    if (activeSubTab === 'reservations') {
      fetchReservations();
    }
  }, [activeBranchId, activeSubTab]);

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
      await Promise.all([refetchCirculation?.(), refetchBooks?.()]);

      const memberObj = memberList.find((m) => String(m.id) === String(scanMemberId));
      let bookObj = null;
      if (selectedCopyId) {
        bookObj = books.find(b => b.copies && b.copies.some(c => c.id === selectedCopyId));
      }
      if (!bookObj && barcodeToIssue) {
        bookObj = books.find(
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

  const handleReturnBook = async (record) => {
    setSaveError('');
    try {
      const result = await api.post(`/circulation/${record.id}/return`, {});
      await Promise.all([refetchCirculation?.(), refetchBooks?.()]);

      setSelectedReceipt({
        receiptNo: 'RCP-' + Math.floor(100000 + Math.random() * 900000),
        type: 'RETURN',
        bookTitle: result.bookTitle || record.bookTitle,
        memberName: result.memberName || record.memberName,
        barcode: record.barcode || '',
        transactionDate: new Date().toLocaleDateString(),
        returnedAt: new Date().toLocaleDateString(),
        finePaid: parseFloat(result.accruedFine || 0),
        tenantName: activeTenant?.name || 'LIBRARICORE'
      });
    } catch (err) {
      setSaveError(err.message || 'Failed to return book');
    }
  };

  const handleRenewBook = async (record) => {
    setSaveError('');
    try {
      await api.post(`/circulation/${record.id}/renew`, { borrowDays });
      await refetchCirculation?.();
    } catch (err) {
      setSaveError(err.message || 'Failed to renew book');
    }
  };

  const handlePayPartialFine = async (recordId) => {
    setSaveError('');
    try {
      await api.post(`/circulation/${recordId}/pay-fine`, { amount: parseFloat(partialPayment) });
      await refetchCirculation?.();
      setPayingFineId(null);
    } catch (err) {
      setSaveError(err.message || 'Failed to record fine payment');
    }
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-[#111a30] p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-[#1e293b] shadow-xs">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Circulation & Issue Desk</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Barcode checkout, holiday-aware smart due dates, overdue triage, holds & fine settlements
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

      {/* Overdue Loans Sub-tab (Extracted for strict SRP) */}
      {activeSubTab === 'overdue' && (
        <OverdueLoansTable
          overdueLoans={overdueCirculation}
          onSendReminder={handleSendReminder}
          onReturn={handleReturnBook}
          onPayFine={(id) => setPayingFineId(id)}
        />
      )}

      {/* Hold Queue & Reservations Sub-tab (Extracted for strict SRP) */}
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

      {/* Active Loans Sub-tab (Extracted for strict SRP) */}
      {activeSubTab === 'active' && (
        <ActiveLoansTable
          loans={tenantCirculation}
          onReturn={handleReturnBook}
          onRenew={handleRenewBook}
          onPayFine={(id) => setPayingFineId(id)}
        />
      )}

      {/* Issue Book Kiosk Form (Extracted for strict SRP) */}
      {activeSubTab === 'issue' && (
        <IssueBookKiosk
          books={books}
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

      {/* Pay Fine Modal (Extracted for strict SRP) */}
      <PayFineModal
        payingFineId={payingFineId}
        partialPayment={partialPayment}
        setPartialPayment={setPartialPayment}
        onClose={() => setPayingFineId(null)}
        onSubmit={handlePayPartialFine}
      />

      {/* Thermal Receipt Modal (Extracted for strict SRP) */}
      <ThermalReceiptModal
        selectedReceipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}
