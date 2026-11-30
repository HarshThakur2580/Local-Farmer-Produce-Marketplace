'use client';

import { useEffect, useState } from 'react';
import Icon from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';

const SUBJECT_OPTIONS = [
  'Product Availability',
  'Bulk / Wholesale Order',
  'Delivery Timing',
  'Farm Visit Request',
  'General Question',
];

function formatWhatsAppNumber(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.length > 10 && digits.startsWith('0')) return `91${digits.slice(-10)}`;
  return digits;
}

export default function ContactFarmerModal({ farmer, onClose }) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('message'); // default to real inquiry or direct contact
  const [copiedType, setCopiedType] = useState(null);
  const [form, setForm] = useState({
    senderName: user?.fullName || '',
    senderContact: user?.phone || user?.email || '',
    subject: SUBJECT_OPTIONS[0],
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentInquiry, setSentInquiry] = useState(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const waNumber = formatWhatsAppNumber(farmer.phone);
  const whatsAppMessage = encodeURIComponent(
    `Hello ${farmer.name}, I found ${farmer.farmName} on Farm Fresh Market and would like to inquire about your fresh products.`
  );
  const whatsAppUrl = waNumber ? `https://wa.me/${waNumber}?text=${whatsAppMessage}` : null;

  const gmailUrl = farmer.email
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(farmer.email)}&su=${encodeURIComponent(
        `Inquiry for ${farmer.farmName} via Farm Fresh Market`
      )}&body=${encodeURIComponent(`Hello ${farmer.name},\n\nI am reaching out regarding your products on Farm Fresh Market.\n`)}`
    : null;

  const copyToClipboard = async (text, type) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const input = document.createElement('textarea');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setError('Could not copy automatically. Please copy manually.');
    }
  };

  const handleSendInquiry = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmerId: farmer.id,
          senderName: form.senderName,
          senderContact: form.senderContact,
          subject: form.subject,
          message: form.message,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Unable to send your inquiry.');
        return;
      }
      setSentInquiry(data.inquiry);
    } catch (err) {
      console.error('Send inquiry error:', err);
      setError('Network error while sending inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-farmer-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#fffef8] rounded-[2rem] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#155d38]/15 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#155d38]/10">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#e5f7e8] text-[#155d38] flex items-center justify-center shrink-0">
              <Icon name="farmer" className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 id="contact-farmer-title" className="text-xl font-black text-gray-900 leading-tight truncate">
                Contact {farmer.name}
              </h3>
              <p className="text-xs font-semibold text-[#155d38] mt-0.5 truncate">
                {farmer.farmName} · {farmer.location}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 grid place-items-center transition shrink-0"
            aria-label="Close dialog"
          >
            <Icon name="close" className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#e5f7e8] rounded-xl my-5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('message')}
            className={`py-2.5 rounded-lg transition ${
              activeTab === 'message' ? 'bg-[#032515] text-white shadow-xs' : 'text-[#155d38] hover:text-[#032515]'
            }`}
          >
            Send Inquiry
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('direct')}
            className={`py-2.5 rounded-lg transition ${
              activeTab === 'direct' ? 'bg-[#032515] text-white shadow-xs' : 'text-[#155d38] hover:text-[#032515]'
            }`}
          >
            Phone · WhatsApp · Email
          </button>
        </div>

        {/* Tab 1: Real Persisted Inquiry Form */}
        {activeTab === 'message' && (
          <div>
            {sentInquiry ? (
              <div className="p-6 text-center bg-[#e5f7e8] rounded-2xl border border-[#79e87e]/40 space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-[#155d38] text-white grid place-items-center">
                  <Icon name="check" className="w-6 h-6" />
                </div>
                <h4 className="text-base font-black text-[#10251a]">Inquiry Sent & Saved!</h4>
                <p className="text-xs text-[#40564a] leading-relaxed">
                  Your message has been delivered to <strong>{farmer.name}&apos;s</strong> farmer inbox.
                  They can read and reply directly from their dashboard or reach you at <strong>{sentInquiry.senderContact}</strong>.
                </p>
                <p className="text-[11px] font-mono text-[#155d38] bg-white/80 inline-block px-3 py-1 rounded-lg">
                  Ref: #{sentInquiry.id.slice(-8).toUpperCase()}
                </p>
                <div className="pt-2 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSentInquiry(null);
                      setForm((prev) => ({ ...prev, message: '' }));
                    }}
                    className="text-xs font-bold text-[#155d38] underline"
                  >
                    Send another
                  </button>
                  {whatsAppUrl && (
                    <a
                      href={whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#25D366] text-white"
                    >
                      Also chat on WhatsApp
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendInquiry} className="space-y-3.5">
                {error && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                    {error}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#40564a] mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={form.senderName}
                      onChange={(e) => setForm((p) => ({ ...p, senderName: e.target.value }))}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#40564a] mb-1">Your Phone or Email *</label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={form.senderContact}
                      onChange={(e) => setForm((p) => ({ ...p, senderContact: e.target.value }))}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#40564a] mb-1">Topic</label>
                  <select
                    value={form.subject}
                    onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                    className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#155d38]"
                  >
                    {SUBJECT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#40564a] mb-1">Your Message *</label>
                  <textarea
                    rows={4}
                    required
                    minLength={5}
                    maxLength={1500}
                    value={form.message}
                    onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder={`Ask ${farmer.name} about fresh harvest availability, bulk pricing, delivery timing, or farm visits...`}
                    className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full text-xs py-3 disabled:opacity-60"
                >
                  {submitting ? 'Sending Inquiry…' : `Send Inquiry to ${farmer.farmName}`}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: Direct Contact Options */}
        {activeTab === 'direct' && (
          <div className="space-y-3.5">
            {/* Phone */}
            <div className="p-4 rounded-2xl bg-[#f7f6ee] border border-[#155d38]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-white border border-[#155d38]/10 grid place-items-center text-[#155d38]">
                  <Icon name="phone" className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Phone Call</p>
                  <p className="text-sm font-black text-gray-900">{farmer.phone || 'Not provided'}</p>
                </div>
              </div>
              {farmer.phone && (
                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => copyToClipboard(farmer.phone, 'phone')}
                    className="text-xs font-bold px-3 py-1.5 rounded-lg border border-[#155d38]/20 bg-white hover:bg-[#e5f7e8] text-[#155d38] flex items-center gap-1 transition"
                  >
                    <Icon name={copiedType === 'phone' ? 'check' : 'copy'} className="w-3.5 h-3.5" />
                    {copiedType === 'phone' ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={`tel:${farmer.phone}`}
                    className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#155d38] hover:bg-[#032515] text-white transition"
                  >
                    Call
                  </a>
                </div>
              )}
            </div>

            {/* WhatsApp */}
            {whatsAppUrl && (
              <div className="p-4 rounded-2xl bg-[#e5f7e8] border border-[#79e87e]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#25D366] text-white grid place-items-center font-black text-base">
                    WA
                  </span>
                  <div>
                    <p className="text-[11px] font-bold text-[#155d38] uppercase tracking-wider">WhatsApp Chat</p>
                    <p className="text-xs text-[#40564a]">Start a direct chat with a pre-filled greeting</p>
                  </div>
                </div>
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white self-end sm:self-center whitespace-nowrap shadow-xs transition"
                >
                  Open WhatsApp →
                </a>
              </div>
            )}

            {/* Email (Copy + Open Gmail Web so Windows doesn't show broken mailto popup) */}
            <div className="p-4 rounded-2xl bg-[#f7f6ee] border border-[#155d38]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-white border border-[#155d38]/10 grid place-items-center text-[#155d38] shrink-0">
                  <Icon name="mail" className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Email Address</p>
                  <p className="text-xs sm:text-sm font-black text-gray-900 truncate max-w-[200px]">{farmer.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => copyToClipboard(farmer.email, 'email')}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg border border-[#155d38]/20 bg-white hover:bg-[#e5f7e8] text-[#155d38] flex items-center gap-1 transition"
                >
                  <Icon name={copiedType === 'email' ? 'check' : 'copy'} className="w-3.5 h-3.5" />
                  {copiedType === 'email' ? 'Copied' : 'Copy'}
                </button>
                {gmailUrl && (
                  <a
                    href={gmailUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#155d38] hover:bg-[#032515] text-white transition"
                  >
                    Gmail
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 pt-3 border-t border-[#155d38]/10 text-center">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-gray-500 hover:text-gray-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
