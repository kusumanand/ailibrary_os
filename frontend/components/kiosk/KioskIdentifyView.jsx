import React from 'react';
import { ArrowLeft, QrCode } from 'lucide-react';

/**
 * KioskIdentifyView
 * Single Responsibility: Member identification screen with touch soft-keypad and barcode input.
 */
export default function KioskIdentifyView({
  memberInput,
  setMemberInput,
  memberError,
  isIdentifying,
  onIdentifyMember,
  onBackToHome
}) {
  return (
    <div className="max-w-md mx-auto w-full bg-[#111827] border border-white/10 p-8 rounded-3xl shadow-2xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onBackToHome}
          className="text-slate-400 hover:text-white flex items-center gap-1 text-xs font-bold"
        >
          <ArrowLeft size={16} /> Back to Home
        </button>
        <span className="text-xs font-bold text-purple-400 uppercase">Step 1 of 2</span>
      </div>

      <div className="text-center space-y-1">
        <div className="w-16 h-16 bg-purple-600/20 border border-purple-500/40 rounded-2xl flex items-center justify-center text-purple-400 mx-auto">
          <QrCode size={32} />
        </div>
        <h3 className="text-xl font-bold text-white pt-2">Member Identification</h3>
        <p className="text-xs text-slate-400">Scan your Library Card or enter your Member ID below</p>
      </div>

      {memberError && (
        <div className="p-3 rounded-2xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-xs font-semibold text-center">
          {memberError}
        </div>
      )}

      <form onSubmit={onIdentifyMember} className="space-y-4">
        <div>
          <input
            type="text"
            autoFocus
            required
            placeholder="Enter Member ID or Email..."
            className="w-full px-4 py-3.5 rounded-2xl bg-[#0a0f1d] border border-purple-500/40 text-white text-base font-bold placeholder-slate-500 text-center focus:outline-none focus:ring-2 focus:ring-purple-500"
            value={memberInput}
            onChange={(e) => setMemberInput(e.target.value)}
          />
        </div>

        {/* Touch Soft Keypad */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'DEL'].map((btn) => (
            <button
              key={btn}
              type="button"
              onClick={() => {
                if (btn === 'CLEAR') setMemberInput('');
                else if (btn === 'DEL') setMemberInput((prev) => prev.slice(0, -1));
                else setMemberInput((prev) => prev + btn);
              }}
              className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-bold text-sm text-slate-200 transition-colors"
            >
              {btn}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={isIdentifying}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-purple-600/30 disabled:opacity-50 transition-all"
        >
          {isIdentifying ? 'Verifying Account...' : 'Continue'}
        </button>
      </form>
    </div>
  );
}
