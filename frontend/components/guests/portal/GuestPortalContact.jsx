import React from 'react';
import { HelpCircle, Mail, RefreshCw, Send } from 'lucide-react';

/**
 * GuestPortalContact
 * Single Responsibility: FAQ accordion and public guest inquiry submission form.
 */
export default function GuestPortalContact({
  faqs = [],
  contactSuccess,
  contactError,
  contactForm,
  setContactForm,
  contactSubmitting,
  onContactSubmit
}) {
  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2">
          <HelpCircle className="text-indigo-500" size={24} /> Help Center & Contact Library
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Find quick answers to common questions or submit a direct inquiry to our library administration.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* FAQ Accordion Column */}
        <div className="space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
          {faqs.map((f) => (
            <div key={f.id} className="glass-card p-5 rounded-2xl border border-slate-200 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-400">
                <span>{f.category}</span>
              </div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">{f.question}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{f.answer}</p>
            </div>
          ))}
        </div>

        {/* Contact Form Column */}
        <div className="glass-card p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-white/10 space-y-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Mail size={18} className="text-indigo-500" /> Send an Inquiry
          </h2>

          {contactSuccess && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
              {contactSuccess}
            </div>
          )}

          {contactError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-bold">
              {contactError}
            </div>
          )}

          <form onSubmit={onContactSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Your Full Name *
              </label>
              <input
                type="text"
                required
                className="input-field py-2 rounded-xl"
                placeholder="e.g. Jane Doe"
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  className="input-field py-2 rounded-xl"
                  placeholder="jane@example.com"
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  className="input-field py-2 rounded-xl"
                  placeholder="+1 (555) 000-0000"
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Subject *
              </label>
              <input
                type="text"
                required
                className="input-field py-2 rounded-xl"
                placeholder="e.g. Membership Inquiry / Book Request"
                value={contactForm.subject}
                onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                Message *
              </label>
              <textarea
                required
                rows={4}
                className="input-field py-2 rounded-xl"
                placeholder="How can our library team assist you?"
                value={contactForm.message}
                onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
              />
            </div>

            <button
              type="submit"
              disabled={contactSubmitting}
              className="w-full btn btn-primary py-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
            >
              {contactSubmitting ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />}{' '}
              Submit Inquiry
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
