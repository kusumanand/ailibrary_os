'use client';
import React from 'react';
import { QrCode, Printer } from 'lucide-react';

export default function MemberDigitalPassTab({
  activeTenant,
  profile = {},
  user
}) {
  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 text-white rounded-3xl p-8 shadow-2xl border border-white/10 relative overflow-hidden space-y-6">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-[10px] font-bold tracking-widest uppercase text-cyan-200">LIBRARICORE Member Pass</p>
            <h3 className="text-xl font-black mt-1">{activeTenant?.name || 'Central Library'}</h3>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center font-bold text-lg">
            📚
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-[10px] text-indigo-200 uppercase font-bold">Member Name</p>
            <p className="font-extrabold text-sm">{profile.name || user?.full_name}</p>
          </div>
          <div>
            <p className="text-[10px] text-indigo-200 uppercase font-bold">Membership Tier</p>
            <p className="font-extrabold text-sm">{profile.membershipPlan || 'Standard Scholar'}</p>
          </div>
          <div>
            <p className="text-[10px] text-indigo-200 uppercase font-bold">Card Number</p>
            <p className="font-mono font-bold text-cyan-300">{profile.cardNumber || 'LC-84920'}</p>
          </div>
          <div>
            <p className="text-[10px] text-indigo-200 uppercase font-bold">Valid Until</p>
            <p className="font-semibold">{profile.expiryDate ? new Date(profile.expiryDate).toLocaleDateString() : 'Annual Active'}</p>
          </div>
        </div>

        {/* Visual Barcode & QR code identifier */}
        <div className="pt-4 border-t border-white/10 flex items-center justify-between">
          <div className="space-y-1">
            <div className="font-mono text-sm tracking-widest text-center font-bold bg-white text-slate-900 py-1.5 px-4 rounded-lg">
              ||| | | |||| | ||| ||| |
            </div>
            <p className="text-[9px] font-mono text-center text-cyan-200">{profile.cardBarcode || 'MEM-84920'}</p>
          </div>

          <div className="w-14 h-14 bg-white rounded-xl p-1.5 flex items-center justify-center shrink-0">
            <QrCode size={44} className="text-slate-900" />
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <button
          onClick={() => window.print()}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-2 shadow-lg"
        >
          <Printer size={15} /> Print Physical Card
        </button>
      </div>
    </div>
  );
}
