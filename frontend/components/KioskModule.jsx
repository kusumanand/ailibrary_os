'use client';
import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  RefreshCw, 
  RotateCw, 
  Bookmark, 
  Search, 
  HelpCircle, 
  ShieldAlert, 
  User, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Printer, 
  Clock, 
  LogOut, 
  ChevronRight, 
  Layers, 
  Building2, 
  CreditCard,
  QrCode,
  ArrowLeft,
  Check
} from 'lucide-react';
import { api } from '../lib/api';
import KioskHeaderBar from './kiosk/KioskHeaderBar';
import KioskHomeMenu from './kiosk/KioskHomeMenu';
import KioskIdentifyView from './kiosk/KioskIdentifyView';
import KioskIssueView from './kiosk/KioskIssueView';
import KioskReturnView from './kiosk/KioskReturnView';
import KioskRenewView from './kiosk/KioskRenewView';
import KioskSearchView from './kiosk/KioskSearchView';
import KioskHelpView from './kiosk/KioskHelpView';
import KioskReceiptView from './kiosk/KioskReceiptView';
import KioskStaffOverrideModal from './kiosk/KioskStaffOverrideModal';

export default function KioskModule() {
  // Session & Branch Context
  const [session, setSession] = useState(null);
  const [activeMode, setActiveMode] = useState('home'); // 'home' | 'identify' | 'issue' | 'return' | 'renew' | 'my_books' | 'search' | 'help' | 'receipt'
  const [targetMode, setTargetMode] = useState('home'); // Mode to jump to after identification

  // Member State
  const [member, setMember] = useState(null);
  const [memberInput, setMemberInput] = useState('');
  const [memberError, setMemberError] = useState('');
  const [isIdentifying, setIsIdentifying] = useState(false);

  // Scanned Items Tray
  const [scannedItems, setScannedItems] = useState([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanError, setScanError] = useState('');
  const [isScanning, setIsScanning] = useState(false);

  // Active Loans & History
  const [memberLoans, setMemberLoans] = useState([]);

  // Catalog Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Transaction Receipt
  const [receiptData, setReceiptData] = useState(null);
  const printRef = useRef(null);

  // Staff Override Modal
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffError, setStaffError] = useState('');
  const [staffInfo, setStaffInfo] = useState(null);
  const [isStaffSubmitting, setIsStaffSubmitting] = useState(false);

  // 60-Second Idle Countdown Timer
  const [idleTimeLeft, setIdleTimeLeft] = useState(60);
  const idleTimerRef = useRef(null);

  // Current Clock
  const [currentTime, setCurrentTime] = useState('');

  // Start Kiosk Session
  const initSession = async () => {
    try {
      const data = await api.post('/kiosk/session/start', {});
      setSession(data);
    } catch (err) {
      console.error('Failed to init kiosk session:', err);
    }
  };

  useEffect(() => {
    initSession();
    const clockInterval = setInterval(() => {
      const d = new Date();
      setCurrentTime(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' — ' + d.toLocaleDateString());
    }, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  // Idle Timer Reset
  const resetIdleTimer = () => {
    setIdleTimeLeft(60);
  };

  useEffect(() => {
    if (activeMode === 'home') return;

    idleTimerRef.current = setInterval(() => {
      setIdleTimeLeft(prev => {
        if (prev <= 1) {
          handleFullReset();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(idleTimerRef.current);
  }, [activeMode]);

  // Full Session Reset
  const handleFullReset = () => {
    setActiveMode('home');
    setMember(null);
    setMemberInput('');
    setMemberError('');
    setScannedItems([]);
    setBarcodeInput('');
    setScanError('');
    setReceiptData(null);
    setStaffInfo(null);
    setIdleTimeLeft(60);
  };

  // Identify Member
  const handleIdentifyMember = async (e) => {
    if (e) e.preventDefault();
    if (!memberInput.trim()) return;
    setMemberError('');
    setIsIdentifying(true);
    resetIdleTimer();
    try {
      const data = await api.post('/kiosk/member/identify', { memberQuery: memberInput.trim() });
      setMember(data);
      if (targetMode === 'renew' || targetMode === 'my_books') {
        const loans = await api.get(`/kiosk/member/loans?memberId=${data.memberId}`).catch(() => []);
        setMemberLoans(loans || []);
      }
      setActiveMode(targetMode === 'identify' ? 'issue' : targetMode);
    } catch (err) {
      setMemberError(err.message || 'Member account not found.');
    } finally {
      setIsIdentifying(false);
    }
  };

  // Scan Barcode
  const handleScanBarcode = async (e) => {
    if (e) e.preventDefault();
    if (!barcodeInput.trim()) return;
    const code = barcodeInput.trim().toUpperCase();
    setBarcodeInput('');
    setScanError('');
    resetIdleTimer();

    // Check duplicate scan in tray
    if (scannedItems.some(i => i.barcode.toUpperCase() === code)) {
      setScanError(`Barcode ${code} is already in your current scanned list.`);
      return;
    }

    setIsScanning(true);
    try {
      const data = await api.post('/kiosk/barcode/scan', { barcode: code });
      setScannedItems(prev => [...prev, data]);
    } catch (err) {
      setScanError(err.message || 'Barcode not recognized');
    } finally {
      setIsScanning(false);
    }
  };

  // Remove Item from Tray
  const handleRemoveScannedItem = (barcode) => {
    setScannedItems(prev => prev.filter(i => i.barcode !== barcode));
  };

  // Confirm Multi-Book Issue
  const handleConfirmIssue = async () => {
    if (!member || scannedItems.length === 0) return;
    setIsScanning(true);
    setScanError('');
    try {
      const res = await api.post('/kiosk/issue', {
        memberId: member.memberId,
        barcodes: scannedItems.map(i => i.barcode),
        staffOverrideBy: staffInfo?.staffId
      });
      setReceiptData({
        type: 'ISSUE',
        transactionId: res.transactionId,
        memberName: res.memberName,
        items: res.items,
        timestamp: new Date().toLocaleString()
      });
      setActiveMode('receipt');
    } catch (err) {
      setScanError(err.message || 'Failed to complete book issue transaction');
    } finally {
      setIsScanning(false);
    }
  };

  // Confirm Multi-Book Return
  const handleConfirmReturn = async () => {
    if (scannedItems.length === 0) return;
    setIsScanning(true);
    setScanError('');
    try {
      const res = await api.post('/kiosk/return', {
        barcodes: scannedItems.map(i => i.barcode),
        staffOverrideBy: staffInfo?.staffId
      });
      setReceiptData({
        type: 'RETURN',
        transactionId: res.transactionId,
        items: res.items,
        totalFine: res.totalFine,
        timestamp: new Date().toLocaleString()
      });
      setActiveMode('receipt');
    } catch (err) {
      setScanError(err.message || 'Failed to complete book return transaction');
    } finally {
      setIsScanning(false);
    }
  };

  // Confirm 1-Click Renew
  const handleConfirmRenew = async (barcode) => {
    if (!member) return;
    try {
      const res = await api.post('/kiosk/renew', {
        memberId: member.memberId,
        barcode
      });
      setReceiptData({
        type: 'RENEWAL',
        transactionId: res.transactionId,
        items: [{ bookTitle: res.bookTitle, barcode: res.barcode, dueDate: res.newDueDate }],
        timestamp: new Date().toLocaleString()
      });
      setActiveMode('receipt');
    } catch (err) {
      alert(err.message || 'Failed to renew book');
    }
  };

  // Execute Catalog Search
  const handleSearchCatalog = async (e) => {
    if (e) e.preventDefault();
    setIsSearching(true);
    try {
      const data = await api.get(`/kiosk/catalog/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchResults(data || []);
    } catch (err) {
      console.error('Catalog search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  // Staff Override Submission
  const handleStaffOverrideSubmit = async (e) => {
    e.preventDefault();
    setStaffError('');
    setIsStaffSubmitting(true);
    try {
      const data = await api.post('/kiosk/staff-override', { email: staffEmail, password: staffPassword });
      setStaffInfo(data);
      setShowStaffModal(false);
      setStaffPassword('');
    } catch (err) {
      setStaffError(err.message || 'Invalid staff credentials');
    } finally {
      setIsStaffSubmitting(false);
    }
  };

  return (
    <div onClick={resetIdleTimer} className="min-h-screen bg-[#0a0f1d] text-white flex flex-col justify-between p-4 md:p-8 select-none">
      
      {/* Top Header Bar (Extracted for strict SRP) */}
      <KioskHeaderBar
        session={session}
        currentTime={currentTime}
        activeMode={activeMode}
        idleTimeLeft={idleTimeLeft}
        staffInfo={staffInfo}
        onOpenStaffModal={() => {
          setShowStaffModal(true);
          setStaffError('');
        }}
        onExitKiosk={handleFullReset}
      />

      {/* Main Kiosk Content Area */}
      <main className="my-6 flex-1 flex flex-col justify-center">
        {/* 1. KIOSK HOME SCREEN (Extracted for strict SRP) */}
        {activeMode === 'home' && (
          <KioskHomeMenu
            onSelectMode={(target, active) => {
              setTargetMode(target);
              setActiveMode(active);
              if (target === 'return') setScannedItems([]);
              if (target === 'search') {
                setSearchQuery('');
                setSearchResults([]);
              }
            }}
          />
        )}

        {/* 2. MEMBER IDENTIFICATION SCREEN (Extracted for strict SRP) */}
        {activeMode === 'identify' && (
          <KioskIdentifyView
            memberInput={memberInput}
            setMemberInput={setMemberInput}
            memberError={memberError}
            isIdentifying={isIdentifying}
            onIdentifyMember={handleIdentifyMember}
            onBackToHome={() => setActiveMode('home')}
          />
        )}

        {/* 3. ISSUE BOOK WORKFLOW (Extracted for strict SRP) */}
        {activeMode === 'issue' && member && (
          <KioskIssueView
            member={member}
            barcodeInput={barcodeInput}
            setBarcodeInput={setBarcodeInput}
            onScanBarcode={handleScanBarcode}
            isScanning={isScanning}
            scanError={scanError}
            scannedItems={scannedItems}
            onRemoveScannedItem={handleRemoveScannedItem}
            calculatedDueDate={calculateSmartDueDate(14)}
            onConfirmIssue={handleConfirmIssue}
          />
        )}

        {/* 4. RETURN BOOK WORKFLOW (Extracted for strict SRP) */}
        {activeMode === 'return' && (
          <KioskReturnView
            barcodeInput={barcodeInput}
            setBarcodeInput={setBarcodeInput}
            onScanBarcode={handleScanBarcode}
            isScanning={isScanning}
            scanError={scanError}
            scannedItems={scannedItems}
            onRemoveScannedItem={handleRemoveScannedItem}
            onConfirmReturn={handleConfirmReturn}
          />
        )}

        {/* 5. RENEW & MY BOOKS WORKFLOW (Extracted for strict SRP) */}
        {(activeMode === 'renew' || activeMode === 'my_books') && member && (
          <KioskRenewView
            memberLoans={memberLoans}
            onConfirmRenew={handleConfirmRenew}
          />
        )}

        {/* 6. CATALOG SEARCH (Extracted for strict SRP) */}
        {activeMode === 'search' && (
          <KioskSearchView
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            onSearchCatalog={handleSearchCatalog}
            isSearching={isSearching}
            searchResults={searchResults}
          />
        )}

        {/* 7. HELP SCREEN (Extracted for strict SRP) */}
        {activeMode === 'help' && (
          <KioskHelpView onReturnHome={() => setActiveMode('home')} />
        )}

        {/* 8. RECEIPT VIEW (Extracted for strict SRP) */}
        {activeMode === 'receipt' && receiptData && (
          <KioskReceiptView
            receiptData={receiptData}
            printRef={printRef}
            onPrint={() => window.print()}
            onDone={handleFullReset}
          />
        )}
      </main>

      {/* Staff Override Authentication Modal (Extracted for strict SRP) */}
      <KioskStaffOverrideModal
        isOpen={showStaffModal}
        onClose={() => setShowStaffModal(false)}
        staffError={staffError}
        staffEmail={staffEmail}
        setStaffEmail={setStaffEmail}
        staffPassword={staffPassword}
        setStaffPassword={setStaffPassword}
        isStaffSubmitting={isStaffSubmitting}
        onSubmit={handleStaffOverrideSubmit}
      />

      {/* Footer */}
      <footer className="text-center text-xs text-slate-500 py-2">
        AI Library OS • Production Self-Service Kiosk v2.0 • Touch Enabled
      </footer>
    </div>
  );
}
