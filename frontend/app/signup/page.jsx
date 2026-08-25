'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Layers, 
  Building2, 
  Mail, 
  Lock, 
  User, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  ShieldCheck, 
  Globe, 
  Check, 
  ShieldAlert
} from 'lucide-react';
import { api, saveAuth } from '../../lib/api';

export default function SignupPage() {
  const router = useRouter();
  const [orgName, setOrgName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedTier, setSelectedTier] = useState('basic');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    if (!selectedTier) {
      setErrorMessage('Please select a subscription plan.');
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await api.post('/auth/register', {
        orgName,
        subdomain,
        adminName,
        adminEmail,
        password,
        tier: selectedTier
      });
      saveAuth(response.user, response.tokens);
      router.push('/dashboard');
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col lg:flex-row font-sans relative overflow-hidden">
      {/* Background Glow */}
      <div className="pointer-events-none absolute -top-40 -right-40 w-[600px] h-[600px] bg-purple-600/15 rounded-full blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-[120px]" />

      {/* Left Column: Branding Showcase */}
      <div className="hidden lg:flex lg:w-1/2 p-12 flex-col justify-between relative z-10 border-r border-white/10 bg-[#080d1a]/80 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-xl shadow-indigo-500/30">
            <Layers size={24} />
          </div>
          <div>
            <span className="text-lg font-black tracking-tight block">AI Library OS</span>
            <span className="text-xs text-indigo-300 font-medium">Tenant Provisioning Portal</span>
          </div>
        </div>

        <div className="my-auto max-w-lg py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold mb-6">
            <Globe size={14} /> Instant Subdomain Deployment
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight mb-4">
            Provision Your Library SaaS Tenant in <span className="bg-gradient-to-r from-cyan-400 via-indigo-300 to-purple-300 bg-clip-text text-transparent">Seconds</span>
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-8">
            Get an isolated tenant schema, automated role initialization, customizable branch network rules, and subscription tier capabilities.
          </p>

          <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md">
            <div className="font-extrabold text-sm text-indigo-300 mb-2">What is included with your setup:</div>
            {[
              'Dedicated PostgreSQL tenant schema',
              'Pre-configured Head Librarian and Staff permissions',
              'Custom barcode & circulation rules engine',
              '14-day full tier trial without lock-in'
            ].map((item, index) => (
              <div key={index} className="flex items-center gap-3 text-xs text-slate-300">
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-500">
          <span>Enterprise Grade SaaS Engine</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-400" /> ISO 27001 Certified Security</span>
        </div>
      </div>

      {/* Right Column: Registration Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative z-10 overflow-y-auto">
        <div className="w-[520px] max-w-full glass-card p-8 sm:p-10 border border-slate-200 dark:border-white/10 shadow-2xl bg-white dark:bg-[#0b1120]/90 my-auto">
          {/* Mobile Header Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white">
              <Layers size={22} />
            </div>
            <span className="text-xl font-bold text-slate-900 dark:text-white">AI Library OS</span>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Create Tenant Account</h2>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5">
              Register your institution and launch your workspace
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Library Institution / Organization Name
              </label>
              <div className="relative">
                <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  className="input-field pl-10"
                  placeholder="e.g. Metro Central Library"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Custom Workspace Subdomain
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    className="input-field pl-10"
                    placeholder="metro-central"
                    value={subdomain}
                    onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    required
                  />
                </div>
                <span className="text-xs font-mono font-bold text-indigo-600 dark:text-cyan-400 bg-slate-100 dark:bg-white/[0.05] px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 shrink-0">
                  .ailibrary.os
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tenant Admin Name
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    className="input-field pl-10"
                    placeholder="Sarah Connor"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    className="input-field pl-10"
                    placeholder="sarah@metro.org"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  className="input-field pl-10"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Plan Selector Cards */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                Select Initial Subscription Plan
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'basic', label: 'Basic', price: '$49/mo', desc: '1 Branch' },
                  { id: 'standard', label: 'Standard', price: '$199/mo', desc: '3 Branches' },
                  { id: 'premium', label: 'Premium', price: '$499/mo', desc: 'Unlimited' }
                ].map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTier(tier.id)}
                    className={`p-3 rounded-xl border text-left transition-all relative ${
                      selectedTier === tier.id
                        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-600/15 ring-2 ring-indigo-500/30'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:border-slate-300 dark:hover:border-white/20'
                    }`}
                  >
                    {selectedTier === tier.id && (
                      <span className="absolute top-2 right-2 text-indigo-600 dark:text-indigo-400">
                        <Check size={14} />
                      </span>
                    )}
                    <div className="text-xs font-bold text-slate-900 dark:text-white capitalize">{tier.label}</div>
                    <div className="text-[11px] font-extrabold text-indigo-600 dark:text-cyan-400 mt-0.5">{tier.price}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{tier.desc}</div>
                  </button>
                ))}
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
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Provisioning Tenant...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Provision Tenant & Launch Workspace <ArrowRight size={16} />
                </span>
              )}
            </button>
          </form>

          <div className="mt-8 pt-5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Already registered?</span>
            <Link href="/login" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
              Sign In to Tenant Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}