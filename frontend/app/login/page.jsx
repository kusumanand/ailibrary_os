'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Layers,
  Lock,
  Mail,
  Building2,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Eye,
  EyeOff,
  User,
  ShieldAlert,
  UserCheck,
  Sun,
  Moon
} from 'lucide-react';
import { DEMO_ACCOUNTS } from '../../mock/data';
import { api, saveAuth, clearAuth } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingPaymentInfo, setPendingPaymentInfo] = useState(null);
  const [activeDemoRole, setActiveDemoRole] = useState(null);
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('ai-library-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('ai-library-theme', 'light');
    }
  };

  const performLogin = async (loginEmail, loginPassword) => {
    if (!loginEmail || !loginPassword) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const response = await api.post('/auth/login', {
        email: loginEmail.trim(),
        password: loginPassword
      });

      saveAuth(response.user, response.tokens);

      const role = response.user.role;
      if (role === 'super_admin') {
        clearAuth();
        setErrorMessage('Super Admin accounts are not permitted on the tenant frontend. Please use the Super Admin Portal at http://localhost:3001');
        setIsSubmitting(false);
        return;
      } else if (role === 'guest') {
        router.push('/public-library');
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      if (err.code === 'ACCOUNT_PENDING_PAYMENT' || err.message?.includes('pending payment')) {
        setPendingPaymentInfo({
          userId: err.userId,
          tenantId: err.tenantId,
          message: err.message || 'Your account is waiting for payment to activate membership.'
        });
      }
      setErrorMessage(err.message || 'Login failed. Check your email and password.');
      setIsSubmitting(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setPendingPaymentInfo(null);
    performLogin(email, password);
  };

  const handleDemoLogin = (e, demo) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setEmail(demo.email);
    setPassword(demo.password);
    setActiveDemoRole(demo.role);
    setErrorMessage('');
    setPendingPaymentInfo(null);
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'super_admin': return <ShieldCheck size={14} className="text-purple-400" />;
      case 'tenant_admin': return <Building2 size={14} className="text-indigo-400" />;
      case 'librarian': return <UserCheck size={14} className="text-cyan-400" />;
      case 'member': return <User size={14} className="text-emerald-400" />;
      default: return <User size={14} className="text-slate-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#070b18] text-slate-900 dark:text-white flex flex-col lg:flex-row font-sans relative overflow-hidden transition-colors duration-200">
      {/* Top Right Theme Toggle Button */}
      <div className="fixed top-5 right-5 sm:top-6 sm:right-8 z-50">
        <button
          onClick={toggleTheme}
          aria-label="Toggle Theme"
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="p-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white/90 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 backdrop-blur-md transition-all cursor-pointer flex items-center justify-center shadow-lg"
        >
          {darkMode ? <Sun size={20} className="text-amber-400" /> : <Moon size={20} className="text-indigo-600" />}
        </button>
      </div>

      {/* Dynamic Purple Ambient Glow */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[600px] h-[600px] bg-purple-600/15 dark:bg-purple-600/20 rounded-full blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-indigo-600/15 dark:bg-indigo-600/20 rounded-full blur-[140px]" />

      {/* Left Feature Showcase Banner (matching reference hero) */}
      <div className="hidden lg:flex lg:w-1/2 p-12 flex-col justify-between relative z-10 border-r border-slate-200 dark:border-[#26304a] bg-white/90 dark:bg-[#0a0e1f]/90 backdrop-blur-xl transition-colors duration-200">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-xl shadow-purple-500/30">
            <Layers size={24} />
          </div>
          <div>
            <span className="text-lg font-black tracking-tight block text-slate-900 dark:text-white">LIBRARICORE</span>
            <span className="text-xs text-purple-600 dark:text-purple-300 font-medium">Enterprise SaaS Platform</span>
          </div>
        </div>

        <div className="my-auto max-w-lg py-8 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-600 dark:text-purple-300 text-xs font-semibold">
            <Sparkles size={14} className="text-purple-500 dark:text-purple-400" /> Smart Library. Smarter Management.
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">
            Smart Library. <br />
            <span className="bg-gradient-to-r from-purple-600 via-violet-500 to-indigo-600 dark:from-purple-400 dark:via-violet-300 dark:to-cyan-300 bg-clip-text text-transparent">
              Smarter Management.
            </span>
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
            A modern dashboard to manage books, members, and library operations with powerful insights and data-led analytics.
          </p>

          <div className="space-y-3 pt-2">
            {[
              { title: 'Real-time Analytics', desc: 'Track user activities, late fines, and more in real-time.' },
              { title: 'Member Management', desc: 'Add, edit or remove members with ease.' },
              { title: 'Smart Catalog', desc: 'Organize books, categories, and availability effortlessly.' },
              { title: 'Secure & Reliable', desc: 'Advanced security with role-based access control.' }
            ].map((feat, i) => (
              <div key={i} className="p-3.5 rounded-2xl border border-slate-200 dark:border-[#26304a] bg-slate-50 dark:bg-[#111a30]/80 flex items-center gap-3">
                <CheckCircle2 size={18} className="text-purple-500 dark:text-purple-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{feat.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{feat.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200 dark:border-[#26304a] flex items-center justify-between text-xs text-slate-500">
          <span>© {new Date().getFullYear()} LIBRARICORE Inc.</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-500 dark:text-emerald-400" /> Enterprise SLA Guarantee</span>
        </div>
      </div>

      {/* Right Login Form Container */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative z-10">
        <div className="w-[440px] max-w-full p-8 sm:p-10 border border-slate-200 dark:border-[#26304a] shadow-2xl bg-white/95 dark:bg-[#111a30]/95 backdrop-blur-2xl rounded-3xl transition-colors duration-200">
          {/* Mobile Header Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white">
              <Layers size={22} />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">LIBRARICORE</span>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Sign In to Your Library</h2>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5">
              Enter your email and password to log in
            </p>
          </div>

          <form onSubmit={handleLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-slate-400 pointer-events-none"
                />

                <input
                  type="email"
                  autoComplete="off"
                  className="input-field w-full pl-11 bg-slate-50 dark:bg-[#0d1326] border-slate-200 dark:border-[#26304a] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30"
                  placeholder="admin@library.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (activeDemoRole) setActiveDemoRole(null);
                  }}
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-slate-400 pointer-events-none"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className="input-field w-full pl-11 pr-11 bg-slate-50 dark:bg-[#0d1326] border-slate-200 dark:border-[#26304a] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (activeDemoRole) setActiveDemoRole(null);
                  }}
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

            {pendingPaymentInfo ? (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-xs text-amber-700 dark:text-amber-300 space-y-2">
                <div className="flex items-start gap-2">
                  <ShieldAlert size={16} className="shrink-0 mt-0.5 text-amber-500" />
                  <span className="font-semibold">{pendingPaymentInfo.message}</span>
                </div>
                <Link
                  href={`/register?step=2&userId=${pendingPaymentInfo.userId}&tenantId=${pendingPaymentInfo.tenantId || ''}`}
                  className="block text-center py-2 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold transition-all shadow-md"
                >
                  Complete Payment & Activate Account →
                </Link>
              </div>
            ) : errorMessage ? (
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            <button
              type="submit"
              className="btn btn-primary w-full py-3 text-sm rounded-xl mt-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Authenticating...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Sign In to Workspace <ArrowRight size={16} />
                </span>
              )}
            </button>

            {/* Quick Demo Access Bar */}
            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-[#26304a]">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Sparkles size={13} className="text-purple-600 dark:text-purple-400" /> One-Click Role Demos
                </span>
                <span className="text-[10px] text-slate-400">Pre-loaded accounts</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((demo) => (
                  <button
                    key={demo.role}
                    type="button"
                    onClick={(e) => handleDemoLogin(e, demo)}
                    disabled={isSubmitting}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${activeDemoRole === demo.role
                      ? 'bg-purple-600/15 border-purple-500 text-purple-600 dark:text-purple-300 font-bold shadow-sm'
                      : 'bg-slate-50 dark:bg-[#0d1326]/80 border-slate-200 dark:border-[#26304a] text-slate-700 dark:text-slate-200 hover:border-purple-500/50 hover:bg-purple-50 dark:hover:bg-[#151f38] hover:text-purple-600 dark:hover:text-white'
                      }`}
                  >
                    {getRoleIcon(demo.role)}
                    <span className="truncate">{demo.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </form>

          <div className="mt-8 pt-5 border-t border-slate-200 dark:border-[#26304a] flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">New library / institution?</span>
            <Link href="/signup" className="text-purple-600 dark:text-purple-400 font-bold hover:underline hover:text-purple-500 dark:hover:text-purple-300">
              Create Tenant Account
            </Link>
          </div>

          <div className="mt-3 text-center">
            <a
              href="http://localhost:3001/login"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-300 transition-colors"
            >
              Super Admin Console (Port 3001) →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
