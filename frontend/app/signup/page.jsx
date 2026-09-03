'use client';
import React, { useState, useEffect } from 'react';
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
  ShieldAlert,
  Sun,
  Moon,
  CreditCard,
  Zap,
  ArrowLeft,
  RotateCcw,
  Receipt
} from 'lucide-react';
import { api, saveAuth } from '../../lib/api';

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1); // 1: Details & Plan, 2: Payment Checkout, 3: Success Receipt
  const [orgName, setOrgName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedTier, setSelectedTier] = useState('standard');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [darkMode, setDarkMode] = useState(true);

  // Payment order & verification state
  const [orderData, setOrderData] = useState(null);
  const [verifiedResult, setVerifiedResult] = useState(null);
  const [failureReason, setFailureReason] = useState('');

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

  // Step 1: Initiate Tenant Provisioning & Payment Order
  const handleInitiateTenant = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    if (!orgName.trim()) return setErrorMessage('Library / Institution name is required.');
    if (!subdomain.trim()) return setErrorMessage('Custom workspace subdomain is required.');
    if (!adminName.trim()) return setErrorMessage('Tenant Admin name is required.');
    if (!adminEmail.trim()) return setErrorMessage('Admin email address is required.');
    if (!password || password.length < 6) return setErrorMessage('Password must be at least 6 characters.');
    if (!selectedTier) return setErrorMessage('Please select a subscription plan.');

    setIsSubmitting(true);
    try {
      const order = await api.post('/payments/tenant/initiate', {
        orgName: orgName.trim(),
        subdomain: subdomain.trim(),
        adminName: adminName.trim(),
        adminEmail: adminEmail.trim(),
        password,
        tier: selectedTier
      });
      setOrderData(order);
      setStep(2); // Move to Payment Checkout
    } catch (err) {
      setErrorMessage(err.message || 'Failed to initiate tenant provisioning.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: Pay & Verify
  const handlePayAndActivate = async () => {
    if (!orderData) return;
    setIsSubmitting(true);
    setErrorMessage('');

    try {
      // Live Razorpay SDK handler
      if (typeof window !== 'undefined' && window.Razorpay && !orderData.isSandbox) {
        const options = {
          key: orderData.keyId,
          amount: Math.round(orderData.amount * 100),
          currency: orderData.currency || 'INR',
          name: 'AI Library OS',
          description: `${orderData.tierName} Workspace Provisioning`,
          order_id: orderData.orderId,
          prefill: {
            name: adminName,
            email: adminEmail
          },
          theme: { color: '#6366f1' },
          handler: async (response) => {
            await verifyTenantPayment({
              paymentId: orderData.paymentId,
              gatewayOrderId: response.razorpay_order_id,
              gatewayPaymentId: response.razorpay_payment_id,
              gatewaySignature: response.razorpay_signature
            });
          },
          modal: {
            ondismiss: () => setIsSubmitting(false)
          }
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        return;
      }

      // Secure Sandbox Execution (Test Mode)
      const testPaymentId = `pay_tenant_${Date.now()}`;
      const verifyRes = await api.post('/payments/tenant/verify', {
        paymentId: orderData.paymentId,
        gatewayOrderId: orderData.orderId,
        gatewayPaymentId: testPaymentId,
        gatewaySignature: `sandbox_sig_${Date.now()}`
      });

      if (verifyRes.tokens && verifyRes.user) {
        saveAuth(verifyRes.user, verifyRes.tokens);
      }
      setVerifiedResult(verifyRes);
      setStep(3); // Success Receipt
    } catch (err) {
      console.error('Tenant payment failed:', err);
      setFailureReason(err.message || 'Payment verification failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const verifyTenantPayment = async (payload) => {
    try {
      const verifyRes = await api.post('/payments/tenant/verify', payload);
      if (verifyRes.tokens && verifyRes.user) {
        saveAuth(verifyRes.user, verifyRes.tokens);
      }
      setVerifiedResult(verifyRes);
      setStep(3);
    } catch (err) {
      setFailureReason(err.message || 'Verification rejected by backend.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col lg:flex-row font-sans relative overflow-hidden transition-colors duration-200">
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

      {/* Background Glow */}
      <div className="pointer-events-none absolute -top-40 -right-40 w-[600px] h-[600px] bg-purple-600/15 dark:bg-purple-600/15 rounded-full blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 w-[600px] h-[600px] bg-indigo-600/15 dark:bg-indigo-600/15 rounded-full blur-[120px]" />

      {/* Left Column: Branding Showcase */}
      <div className="hidden lg:flex lg:w-1/2 p-12 flex-col justify-between relative z-10 border-r border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#080d1a]/80 backdrop-blur-xl transition-colors duration-200">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-xl shadow-indigo-500/30">
            <Layers size={24} />
          </div>
          <div>
            <span className="text-lg font-black tracking-tight block text-slate-900 dark:text-white">AI Library OS</span>
            <span className="text-xs text-indigo-600 dark:text-indigo-300 font-medium">Tenant Provisioning Portal</span>
          </div>
        </div>

        <div className="my-auto max-w-lg py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300 text-xs font-semibold mb-6">
            <Globe size={14} /> Instant Subdomain Deployment
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight mb-4 text-slate-900 dark:text-white">
            Provision Your Library SaaS Tenant in <span className="bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-600 dark:from-cyan-400 dark:via-indigo-300 dark:to-purple-300 bg-clip-text text-transparent">Seconds</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-8">
            Get an isolated tenant schema, automated role initialization, customizable branch network rules, and subscription tier capabilities.
          </p>

          <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-6 backdrop-blur-md">
            <div className="font-extrabold text-sm text-indigo-600 dark:text-indigo-300 mb-2">What is included with your setup:</div>
            {[
              'Dedicated PostgreSQL tenant schema & branch isolation',
              'Multi-tier RBAC for Tenant Admin, Librarians & Assistants',
              'Integrated payment verification and subscription billing',
              'Guest visitor management with fast QR pass generator'
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>AI Library OS © 2026</span>
          <span className="flex items-center gap-1"><ShieldCheck size={14} className="text-indigo-500" /> Enterprise SLA Guarantee</span>
        </div>
      </div>

      {/* Right Column: Dynamic Form & Payment Flow */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12 relative z-10 overflow-y-auto">
        <div className="w-[520px] max-w-full p-8 sm:p-10 border border-slate-200 dark:border-white/10 shadow-2xl bg-white/95 dark:bg-[#0c1222]/95 backdrop-blur-2xl rounded-3xl transition-colors duration-200">
          
          {/* STEP 1: REGISTRATION & PLAN FORM */}
          {step === 1 && (
            <div>
              <div className="text-center mb-6">
                <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Create Tenant Account</h2>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                  Register your institution and select your subscription tier
                </p>
              </div>

              {errorMessage && (
                <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                  <ShieldAlert size={16} className="shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleInitiateTenant} autoComplete="off" className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Library / Organization Name *
                  </label>
                  <div className="relative">
                    <Building2 size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      autoComplete="off"
                      placeholder="e.g. Metro Public Library"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Custom Workspace Subdomain *
                  </label>
                  <div className="flex items-center">
                    <div className="relative flex-1">
                      <Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="metro"
                        value={subdomain}
                        onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))}
                        className="w-full pl-10 pr-4 py-2.5 rounded-l-xl border border-r-0 border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <span className="px-3 py-2.5 rounded-r-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/10 text-xs font-mono text-indigo-600 dark:text-indigo-300 font-bold">
                      .ailibrary.os
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Tenant Admin Name *
                    </label>
                    <div className="relative">
                      <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="Sarah Jenkins"
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Admin Email *
                    </label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        autoComplete="off"
                        placeholder="sarah@library.com"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Admin Password *
                  </label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      required
                      autoComplete="new-password"
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Plan Selection Cards */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Select Initial Subscription Plan *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'basic', name: 'Basic', price: '$49/mo', inr: '₹3,999/mo', branches: '1 Branch', desc: '5,000 Books' },
                      { id: 'standard', name: 'Standard', price: '$199/mo', inr: '₹15,999/mo', branches: '5 Branches', desc: '25,000 Books', badge: 'Popular' },
                      { id: 'premium', name: 'Premium', price: '$499/mo', inr: '₹39,999/mo', branches: 'Unlimited', desc: '100,000 Books' }
                    ].map((tier) => {
                      const isSelected = selectedTier === tier.id;
                      return (
                        <div
                          key={tier.id}
                          onClick={() => setSelectedTier(tier.id)}
                          className={`p-3 rounded-xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40'
                              : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-slate-300 dark:hover:border-white/20'
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-2 right-2 text-indigo-600 dark:text-indigo-400">
                              <Check size={14} strokeWidth={3} />
                            </div>
                          )}
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">{tier.name}</div>
                            <div className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 mt-0.5">{tier.price}</div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">{tier.inr}</div>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-2 font-medium">
                            {tier.branches}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-purple-600 text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-all shadow-xl shadow-indigo-600/30 disabled:opacity-50 cursor-pointer mt-3 whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin shrink-0" />
                      <span>Generating Secure Order...</span>
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <span>Proceed to Payment Checkout</span>
                      <ArrowRight size={16} className="shrink-0" />
                    </span>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Already registered?</span>
                <Link href="/login" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
                  Sign In to Tenant Portal
                </Link>
              </div>
            </div>
          )}

          {/* STEP 2: PAYMENT CHECKOUT SCREEN */}
          {step === 2 && orderData && (
            <div>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 dark:border-white/10">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">Workspace Payment</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono mt-0.5">Order ID: {orderData.orderId}</p>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1"
                >
                  <ArrowLeft size={14} /> Edit
                </button>
              </div>

              {failureReason && (
                <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
                  {failureReason}
                </div>
              )}

              {/* Price Breakdown */}
              <div className="bg-slate-50 dark:bg-white/[0.03] rounded-xl p-4 border border-slate-200 dark:border-white/10 space-y-2.5 mb-5">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">{orderData.tierName} Base Fee</span>
                  <span className="font-bold text-slate-900 dark:text-white">₹{orderData.baseAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">GST (18% Applicable Tax)</span>
                  <span className="font-bold text-slate-900 dark:text-white">₹{orderData.taxAmount.toLocaleString()}</span>
                </div>
                <div className="border-t border-slate-200 dark:border-white/10 pt-2.5 flex justify-between items-baseline">
                  <span className="font-bold text-slate-900 dark:text-white text-xs">Total Payable Amount</span>
                  <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                    ₹{orderData.amount.toLocaleString()} INR
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] mb-5">
                <ShieldCheck size={18} className="shrink-0 text-emerald-500" />
                <span>256-bit SSL cryptographic checkout. Automatic tenant provisioning upon verified payment.</span>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handlePayAndActivate}
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-indigo-600 to-purple-600 text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-all shadow-xl shadow-indigo-600/30 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <Zap size={16} className="animate-spin shrink-0" />
                      <span>Verifying Payment & Activating...</span>
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <CreditCard size={16} className="shrink-0" />
                      <span>Pay ₹{orderData.amount.toLocaleString()} & Launch Workspace</span>
                    </span>
                  )}
                </button>

                <p className="text-center text-[11px] text-slate-400">
                  Subdomain: <span className="font-mono text-indigo-500 font-bold">{orderData.subdomain}.ailibrary.os</span>
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: SUCCESSFUL ACTIVATION & DASHBOARD LAUNCH */}
          {step === 3 && verifiedResult && (
            <div className="text-center py-2">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-3 border border-emerald-500/20 shadow-lg shadow-emerald-500/10">
                <CheckCircle2 size={32} strokeWidth={2.5} />
              </div>

              <h2 className="text-2xl font-black text-slate-900 dark:text-white">Workspace Activated 🎉</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Your tenant workspace <span className="font-bold text-indigo-500">{verifiedResult.user?.subdomain}.ailibrary.os</span> is now live!
              </p>

              <div className="my-5 p-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-left space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Receipt Number:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{verifiedResult.receiptNumber}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Plan Tier:</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 uppercase">{verifiedResult.tier}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Tenant Admin:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{verifiedResult.user?.fullName}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Status:</span>
                  <span className="font-extrabold text-emerald-500 uppercase">ACTIVE & DEPLOYED</span>
                </div>
              </div>

              <Link
                href="/dashboard"
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-all shadow-lg shadow-indigo-600/30 whitespace-nowrap"
              >
                <span>Launch Tenant Admin Portal</span>
                <ArrowRight size={16} className="shrink-0" />
              </Link>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}