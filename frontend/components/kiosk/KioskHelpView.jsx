import React from 'react';
import { HelpCircle } from 'lucide-react';

/**
 * KioskHelpView
 * Single Responsibility: Step-by-step instructions for using the self-service kiosk.
 */
export default function KioskHelpView({ onReturnHome }) {
  return (
    <div className="max-w-2xl mx-auto w-full bg-[#111827] border border-white/10 p-8 rounded-3xl shadow-2xl space-y-6">
      <h3 className="text-xl font-bold text-white flex items-center gap-2">
        <HelpCircle className="text-purple-400" size={24} /> Kiosk Usage Instructions
      </h3>
      <div className="space-y-4 text-xs text-slate-300">
        <div className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/5 space-y-1">
          <h4 className="font-bold text-purple-300">1. How to Issue a Book</h4>
          <p>Tap &quot;Issue a Book&quot; → Scan your Library Card → Scan book barcodes → Confirm issue to receive receipt.</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/5 space-y-1">
          <h4 className="font-bold text-emerald-300">2. How to Return a Book</h4>
          <p>Tap &quot;Return a Book&quot; → Scan physical book barcode → Place book in drop box → Confirm return.</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#0a0f1d] border border-white/5 space-y-1">
          <h4 className="font-bold text-indigo-300">3. How to Renew a Book</h4>
          <p>Tap &quot;Renew a Book&quot; → Verify Member ID → Click 1-Click Renew next to eligible book.</p>
        </div>
      </div>
      <button
        onClick={onReturnHome}
        className="w-full py-3 rounded-2xl bg-purple-600 text-white font-bold text-xs"
      >
        Return to Kiosk Home
      </button>
    </div>
  );
}
