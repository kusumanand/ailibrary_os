'use client';
import React, { useState } from 'react';
import { Smartphone, Search, QrCode, Scan } from 'lucide-react';

export default function MobileSimulator({ activeTenant, books, members, circulation }) {
  const [appMode, setAppMode] = useState('member');
  const [scannedResult, setScannedResult] = useState(null);

  // Use a real member as the "logged in" demo profile instead of a hardcoded name.
  const demoMember = members[0] || null;

  const handleSimulateScan = () => {
    // Prefer showing a real currently-issued record if one exists.
    const issuedRecord = circulation.find(c => c.status === 'issued' || c.status === 'overdue');

    if (issuedRecord) {
      const dueDate = new Date(issuedRecord.dueDate);
      const daysLeft = Math.ceil((dueDate.getTime() - Date.now()) / 86400000);
      setScannedResult({
        barcode: issuedRecord.barcode,
        title: issuedRecord.bookTitle,
        status: issuedRecord.status === 'overdue'
          ? `Overdue — issued to ${issuedRecord.memberName}`
          : `Issued to ${issuedRecord.memberName} (${daysLeft >= 0 ? `Due in ${daysLeft} days` : `${Math.abs(daysLeft)} days overdue`})`
      });
      return;
    }

    // No active loans — show a real available copy instead.
    const bookWithCopy = books.find(b => b.copies?.some(c => c.status === 'available'));
    if (bookWithCopy) {
      const copy = bookWithCopy.copies.find(c => c.status === 'available');
      setScannedResult({
        barcode: copy.barcode,
        title: bookWithCopy.title,
        status: 'Available on shelf'
      });
    } else {
      setScannedResult({
        barcode: 'N/A',
        title: 'No books in catalog yet',
        status: 'Add a book first to simulate a scan'
      });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Mobile Applications Module</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Interactive mobile application simulator (Member & Librarian apps)</p>
        </div>

        <div className="flex gap-2 bg-slate-900/80 p-1 rounded-full border border-black/10 dark:border-white/10">
          <button 
            className={`btn rounded-full text-xs py-1 px-4 ${appMode === 'member' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setAppMode('member')}
          >
            Member App Simulator
          </button>
          <button 
            className={`btn rounded-full text-xs py-1 px-4 ${appMode === 'librarian' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setAppMode('librarian')}
          >
            Librarian Audit & Scanner App
          </button>
        </div>
      </div>

      <div className="flex justify-center py-4">
        <div className="w-[340px] h-[640px] bg-[var(--bg-main)] border-[10px] border-slate-800 rounded-[44px] shadow-2xl shadow-indigo-500/20 flex flex-col overflow-hidden relative">
          <div className="w-28 h-5 bg-slate-800 rounded-b-2xl mx-auto z-10" />

          <div className={`p-3 text-slate-900 dark:text-white flex justify-between items-center ${appMode === 'member' ? 'bg-gradient-to-r from-indigo-600 to-indigo-800' : 'bg-gradient-to-r from-emerald-600 to-emerald-800'}`}>
            <div>
              <div className="text-[10px] uppercase opacity-80">{activeTenant.name}</div>
              <div className="text-sm font-extrabold">{appMode === 'member' ? 'Member Pocket Library' : 'Librarian Scanner Desk'}</div>
            </div>
            <Smartphone size={18} />
          </div>

          <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3">
            {appMode === 'member' ? (
              <>
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                  <input className="input-field text-xs pl-8 h-8 rounded-full" placeholder="Search books..." />
                </div>

                {demoMember ? (
                  <div className="bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-xl p-3 flex items-center gap-3">
                    <QrCode size={36} className="text-cyan-400" />
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{demoMember.name}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {demoMember.membershipPlan || 'No Plan'} • {demoMember.currentBorrowed} Borrowed
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 text-center py-4">No members registered yet.</div>
                )}

                <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Catalog Titles</div>
                {books.length === 0 && (
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 text-center py-4">No books in catalog yet.</div>
                )}
                {books.slice(0, 3).map(bk => (
                  <div key={bk.id} className="p-2.5 rounded-lg bg-black/[0.02] dark:bg-white/[0.03] border border-black/10 dark:border-white/10 text-xs">
                    <strong className="block text-slate-900 dark:text-white">{bk.title}</strong>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">{bk.author}</span>
                  </div>
                ))}
              </>
            ) : (
              <>
                <div className="bg-emerald-500/10 border border-dashed border-emerald-500/40 rounded-xl h-[180px] flex flex-col items-center justify-center p-3 text-center">
                  <Scan size={36} className="text-emerald-400 mb-2" />
                  <div className="text-xs font-bold text-slate-900 dark:text-white">Camera Barcode / RFID Scanner</div>
                  <button className="btn btn-emerald text-xs mt-3 py-1 px-3" onClick={handleSimulateScan}>
                    Simulate Camera Scan
                  </button>
                </div>

                {scannedResult && (
                  <div className="bg-black/5 dark:bg-white/5 p-3 rounded-lg border border-indigo-500/30 text-xs">
                    <div className="font-bold text-cyan-400">Scanned: {scannedResult.barcode}</div>
                    <div className="text-slate-900 dark:text-white mt-1">{scannedResult.title}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">{scannedResult.status}</div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
