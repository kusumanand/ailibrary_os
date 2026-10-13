'use client';
import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, ArrowRight, ShieldAlert, CheckCircle2, Eye, EyeOff, Sun, Moon, ArrowLeft } from 'lucide-react';
import { api } from '../../lib/api';
import BrandLogo from '../../components/ui/BrandLogo';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setErrorMessage('Missing password reset token. Please check the link from your email or request a new reset link.');
    } else {
      setErrorMessage('');
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!token) {
      setErrorMessage('Missing password reset token. Please request a new link.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setSuccessMessage('Password updated successfully! Redirecting to sign in...');
      setTimeout(() => router.push('/login'), 2000);
    } catch (err) {
      setErrorMessage(err.message || 'Invalid or expired password reset token.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-[440px] max-w-full p-8 sm:p-10 border border-slate-200 dark:border-[#26304a] shadow-2xl bg-white/95 dark:bg-[#111a30]/95 backdrop-blur-2xl rounded-3xl relative z-10 space-y-6 transition-colors duration-200">
      <div className="text-center">
        <div className="flex justify-center mb-4">
          <BrandLogo size="lg" className="rounded-2xl" priority />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Create New Password</h1>
        <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5 leading-relaxed">
          Set your new strong password below to access your account.
        </p>
      </div>

      {errorMessage && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-3.5 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2.5">
          <ShieldAlert size={18} className="shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3.5 text-xs text-emerald-600 dark:text-emerald-400 flex items-start gap-2.5">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="input-field w-full pl-11 pr-11 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-[#0d1326] border-slate-200 dark:border-[#26304a] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Confirm New Password</label>
          <div className="relative">
            <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className="input-field w-full pl-11 pr-11 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-[#0d1326] border-slate-200 dark:border-[#26304a] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30"
              placeholder="••••••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || !token}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-purple-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Updating Password...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              Save New Password <ArrowRight size={16} />
            </span>
          )}
        </button>
      </form>

      <div className="pt-4 border-t border-slate-200 dark:border-[#26304a] text-center">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-purple-600 dark:text-purple-400 hover:text-purple-500 dark:hover:text-purple-300 transition">
          <ArrowLeft size={14} /> Back to Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark') ||
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches) ||
      localStorage.getItem('theme') === 'dark';
    setDarkMode(isDark);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#070b18] text-slate-900 dark:text-white flex items-center justify-center p-4 sm:p-6 relative overflow-hidden font-sans transition-colors duration-200">
      {/* Top Right Theme Toggle Button */}
      <div className="fixed top-5 right-5 sm:top-6 sm:right-8 z-50">
        <button
          onClick={toggleTheme}
          aria-label="Toggle Theme"
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="p-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white/90 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 backdrop-blur-md transition-all cursor-pointer flex items-center justify-center shadow-lg"
        >
          <Sun size={20} className="hidden dark:block text-amber-400" />
          <Moon size={20} className="block dark:hidden text-indigo-600" />
        </button>
      </div>

      <div className="pointer-events-none absolute -top-40 -right-40 w-[600px] h-[600px] bg-purple-600/15 dark:bg-purple-600/20 rounded-full blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 w-[600px] h-[600px] bg-indigo-600/15 dark:bg-indigo-600/20 rounded-full blur-[140px]" />

      <Suspense fallback={
        <div className="w-[440px] p-8 bg-white/90 dark:bg-[#111a30]/95 border border-slate-200 dark:border-[#26304a] rounded-3xl text-center text-xs text-slate-400">
          Loading password reset page...
        </div>
      }>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
