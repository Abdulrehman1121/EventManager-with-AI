'use client';

import React, { useState } from 'react';
import { Metadata } from 'next';
import {
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  Clock,
  ShieldCheck,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Building,
} from 'lucide-react';
import MehfiloLogo from '@/components/MehfiloLogo';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [inquiryType, setInquiryType] = useState('customer_support');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          inquiryType,
          subject,
          message,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to submit inquiry');
      }

      setSubmittedRef(data.referenceNumber);
    } catch (err: any) {
      setError(err.message || 'Submission error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      
      {/* Page Heading */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#065F46]/10 text-[#065F46] text-xs font-bold uppercase tracking-wider">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Support &amp; Assistance</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#1F2933]">
          Contact Mehfilo Pakistan
        </h1>
        <p className="text-sm text-[#667085]">
          Have questions regarding an upcoming booking, vendor onboarding, or custom corporate planning? Our team is here to assist.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Official Contact Channels */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E5E2D9] shadow-xs space-y-6">
            <h2 className="text-lg font-bold text-[#1F2933] font-serif">
              Official Helpdesk Channels
            </h2>

            <div className="space-y-4 text-xs sm:text-sm">
              {/* WhatsApp Support */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1F2933]">WhatsApp Official Desk</h3>
                  <p className="text-[#667085] text-xs mt-0.5">Quick booking verification &amp; order inquiries</p>
                  <a
                    href="https://wa.me/923001234567"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#065F46] hover:underline inline-block mt-1 text-xs"
                  >
                    +92 300 1234567 &rarr;
                  </a>
                </div>
              </div>

              {/* Email Support */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                <div className="w-9 h-9 rounded-xl bg-[#F3F1EB] text-[#1F2933] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4 text-[#065F46]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1F2933]">Email Support</h3>
                  <p className="text-[#667085] text-xs mt-0.5">Official inquiries, dispute mediation &amp; invoices</p>
                  <a
                    href="mailto:support@mehfilo.pk"
                    className="font-bold text-[#065F46] hover:underline inline-block mt-1 text-xs"
                  >
                    support@mehfilo.pk
                  </a>
                </div>
              </div>

              {/* Physical Hubs */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                <div className="w-9 h-9 rounded-xl bg-[#F3F1EB] text-[#1F2933] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4 text-[#065F46]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1F2933]">City Operations Hubs</h3>
                  <p className="text-[#667085] text-xs mt-0.5">
                    Karachi (Clifton Block 4), Lahore (Gulberg III), Islamabad (Blue Area).
                  </p>
                </div>
              </div>

              {/* Working Hours */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E5E2D9]">
                <div className="w-9 h-9 rounded-xl bg-[#F3F1EB] text-[#1F2933] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 text-[#065F46]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1F2933]">Operational Hours</h3>
                  <p className="text-[#667085] text-xs mt-0.5">
                    Mon &ndash; Sat: 9:00 AM &ndash; 9:00 PM PKT<br />
                    <strong className="text-emerald-700">Janazah Support: 24/7 round-the-clock</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[#F3F1EB] flex items-center gap-2 text-xs text-[#667085]">
              <ShieldCheck className="w-4 h-4 text-[#065F46] shrink-0" />
              <span>Registered under SECP as Mehfilo Event Technologies (Pvt.) Ltd.</span>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Contact Form */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E5E2D9] shadow-xs">
            {submittedRef ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-[#065F46] flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold font-serif text-[#1F2933]">
                  Inquiry Dispatched Successfully
                </h3>
                <p className="text-xs sm:text-sm text-[#667085] max-w-md mx-auto">
                  Thank you for reaching out. Your reference ticket number is:
                </p>
                <div className="inline-block bg-[#FAF9F6] border border-[#E5E2D9] px-4 py-2 rounded-xl text-sm font-mono font-bold text-[#065F46]">
                  {submittedRef}
                </div>
                <p className="text-xs text-[#667085]">
                  Our customer service team usually responds within 2-4 business hours.
                </p>
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRef(null);
                      setSubject('');
                      setMessage('');
                    }}
                    className="btn-primary px-6 py-2.5 rounded-xl text-xs font-bold"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-[#1F2933] font-serif">
                    Send Us a Message
                  </h2>
                  <p className="text-xs text-[#667085]">
                    Fill in your details and select the department relevant to your query.
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1F2933] uppercase tracking-wider mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Bilal Tariq"
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs sm:text-sm text-[#1F2933] outline-none focus:border-[#065F46] focus:ring-1 focus:ring-[#065F46] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1F2933] uppercase tracking-wider mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="bilal@example.com"
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs sm:text-sm text-[#1F2933] outline-none focus:border-[#065F46] focus:ring-1 focus:ring-[#065F46] transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1F2933] uppercase tracking-wider mb-1">
                      Pakistani Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs sm:text-sm text-[#1F2933] outline-none focus:border-[#065F46] focus:ring-1 focus:ring-[#065F46] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#1F2933] uppercase tracking-wider mb-1">
                      Inquiry Department *
                    </label>
                    <select
                      value={inquiryType}
                      onChange={(e) => setInquiryType(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs sm:text-sm text-[#1F2933] outline-none focus:border-[#065F46] focus:ring-1 focus:ring-[#065F46] transition"
                    >
                      <option value="customer_support">Customer Booking Support</option>
                      <option value="vendor_inquiry">Vendor Partnership &amp; Onboarding</option>
                      <option value="business_partnership">Corporate Event Planning</option>
                      <option value="general_feedback">General Feedback &amp; Suggestions</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F2933] uppercase tracking-wider mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your inquiry"
                    className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs sm:text-sm text-[#1F2933] outline-none focus:border-[#065F46] focus:ring-1 focus:ring-[#065F46] transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1F2933] uppercase tracking-wider mb-1">
                    Message Details *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Provide relevant event dates, city, and specific requirements..."
                    className="w-full px-3.5 py-2.5 bg-[#FAF9F6] border border-[#E5E2D9] rounded-xl text-xs sm:text-sm text-[#1F2933] outline-none focus:border-[#065F46] focus:ring-1 focus:ring-[#065F46] transition resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary py-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs disabled:opacity-50 transition"
                >
                  {loading ? (
                    <span>Submitting Inquiry...</span>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Inquiry to Helpdesk</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
