'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { Layers, Mail, ArrowRight, ShieldAlert, CheckCircle2, ArrowLeft } from 'lucide-react';
import { api } from '../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsSubmitting(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSuccessMessage('Password reset instructions have been sent to your email address.');
    } catch (err) {
      setErrorMessage(err.message || 'Unable to process request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="dark min-h-screen bg-[#070b18] text-white flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Background Ambient Glow */}
      <div className="pointer-events-none absolute -top-40 -right-40 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[140px]" />

      <div className="w-[440px] max-w-full p-8 sm:p-10 border border-[#26304a] shadow-2xl bg-[#111a30]/95 backdrop-blur-2xl rounded-3xl relative z-10 space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white mx-auto shadow-lg shadow-purple-500/30 mb-4">
            <Layers size={24} />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">Reset Password</h1>
          <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
            Enter your registered email address to receive password reset instructions.
          </p>
        </div>

        {errorMessage && (
          <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-3.5 text-xs text-rose-400 flex items-start gap-2.5">
            <ShieldAlert size={18} className="shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3.5 text-xs text-emerald-400 flex items-start gap-2.5">
            <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="email"
                autoComplete="off"
                className="input-field w-full pl-11 py-2.5 text-xs rounded-xl bg-[#0d1326] border-[#26304a] text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30"
                placeholder="admin@library.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSubmitting ? 'Sending Instructions...' : 'Send Reset Link'} <ArrowRight size={16} />
          </button>
        </form>

        <div className="pt-4 border-t border-[#26304a] text-center">
          <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-400 hover:text-purple-300 transition">
            <ArrowLeft size={14} /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
