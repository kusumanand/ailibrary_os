'use client';
import React, { useState } from 'react';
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
  UserCheck
} from 'lucide-react';
import { DEMO_ACCOUNTS } from '../../mock/data';
import { api, saveAuth } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeDemoRole, setActiveDemoRole] = useState(null);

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
        router.push('/platform');
      } else if (role === 'guest') {
        router.push('/public-library');
      } else {
        router.push('/dashboard');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Login failed. Check your email and password.');
      setIsSubmitting(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setActiveDemoRole(null);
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
    performLogin(demo.email, demo.password);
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
    <div className="min-h-screen bg-slate-950 text-white flex flex-col lg:flex-row font-sans relative overflow-hidden">
      {/* Dynamic Background Accents */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[600px] h-[600px] bg-cyan-500/15 rounded-full blur-[120px]" />

      {/* Left Feature Showcase Banner */}
      <div className="hidden lg:flex lg:w-1/2 p-12 flex-col justify-between relative z-10 border-r border-white/10 bg-[#080d1a]/80 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-xl shadow-indigo-500/30">
            <Layers size={24} />
          </div>
          <div>
            <span className="text-lg font-black tracking-tight block">AI Library OS</span>
            <span className="text-xs text-indigo-300 font-medium">Enterprise SaaS Platform</span>
          </div>
        </div>

        <div className="my-auto max-w-lg py-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-6">
            <Sparkles size={14} /> Multi-Tenant Intelligence Engine
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight mb-4">
            Unified Library Management for <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-cyan-300 bg-clip-text text-transparent">Modern Institutions</span>
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-8">
            Manage catalogue, circulation, memberships, multi-branch logistics, DRM digital assets, and AI demand analytics in one platform.
          </p>

          <div className="space-y-3.5">
            {[
              'PostgreSQL strict tenant data isolation',
              'Role-Based Access Control (RBAC) & feature gating',
              'Smart barcode issue/return kiosk',
              'Real-time demand forecasting & ERP integration'
            ].map((feature, i) => (
              <div key={i} className="flex items-center gap-3 text-xs text-slate-300">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-500">
          <span>© {new Date().getFullYear()} AI Library OS Inc.</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-400" /> Enterprise SLA Guarantee</span>
        </div>
      </div>

      {/* Right Login Form Container */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative z-10">
        <div className="w-[440px] max-w-full glass-card p-8 sm:p-10 border border-slate-200 dark:border-white/10 shadow-2xl bg-white dark:bg-[#0b1120]/90">
          {/* Mobile Header Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white">
              <Layers size={22} />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">AI Library OS</span>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Sign In to Your Library</h2>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5">
              Enter credentials to access your tenant portal
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  className="input-field pl-10"
                  placeholder="admin@library.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pl-10 pr-10"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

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
            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <Sparkles size={13} className="text-indigo-500" /> One-Click Role Demos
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
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                      activeDemoRole === demo.role && isSubmitting
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-indigo-500/50 hover:bg-indigo-50 dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    {getRoleIcon(demo.role)}
                    <span className="truncate">{demo.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </form>

          <div className="mt-8 pt-5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">New institution?</span>
            <Link href="/signup" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
              Create Tenant Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
