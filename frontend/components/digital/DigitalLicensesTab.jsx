'use client';
import React from 'react';
import { KeyRound } from 'lucide-react';

export default function DigitalLicensesTab({
  licenses = [],
  resetLicenseForm,
  setShowLicenseModal
}) {
  return (
    <div className="bg-white dark:bg-[#111a30] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-sm p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
          Allocated Digital Publication Licenses
        </h3>
        <button
          onClick={() => {
            resetLicenseForm();
            setShowLicenseModal(true);
          }}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-purple-600 text-white flex items-center gap-1.5"
        >
          <KeyRound size={13} /> Allocate Seats
        </button>
      </div>

      {licenses.length === 0 ? (
        <p className="text-xs text-slate-400 text-center py-8">No digital licenses allocated.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs align-middle">
            <thead className="bg-slate-50 dark:bg-[#0b1329] text-slate-500 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Digital Publication</th>
                <th className="px-4 py-3">License Key Code</th>
                <th className="px-4 py-3">Seat Utilization</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Valid Until</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {licenses.map((lic) => (
                <tr key={lic.id}>
                  <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">{lic.bookTitle}</td>
                  <td className="px-4 py-3 font-mono text-purple-600 font-bold">{lic.licenseCode}</td>
                  <td className="px-4 py-3 font-bold text-indigo-600">
                    {lic.activeSeats || 0} / {lic.totalSeats} In-Use
                  </td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-600 uppercase">
                      {lic.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{new Date(lic.expiresAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
