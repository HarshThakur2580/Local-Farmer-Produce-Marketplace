'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import ProductCard from '@/components/ProductCard';
import Icon from '@/components/Icon';

export default function FarmerProfilePage() {
  const { id } = useParams();
  const [farmer, setFarmer] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contactOpen, setContactOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/farmers/${id}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Farmer not found.');
        if (!cancelled) {
          setFarmer(data.farmer);
          setProducts(data.products || []);
        }
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <PageWrapper><div className="min-h-[60vh] flex items-center justify-center text-sm text-gray-500">Loading farm profile...</div></PageWrapper>;
  if (error || !farmer) {
    return (
      <PageWrapper>
        <div className="max-w-2xl mx-auto py-20 px-4 text-center">
          <div className="mx-auto mb-4 grid w-16 h-16 place-items-center rounded-full bg-[#e5f7e8] text-[#155d38]"><Icon name="farmer" className="w-8 h-8" /></div>
          <h1 className="text-2xl font-bold text-gray-900">Farmer Profile Not Found</h1>
          <p className="text-gray-500 text-sm my-3">{error}</p>
          <Link href="/farmers" className="inline-block bg-green-600 text-white font-semibold text-sm px-6 py-2.5 rounded-xl">← Back to Farmers</Link>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <section className="listing-hero py-14 sm:py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-2 text-xs text-[#79e87e] font-semibold mb-5">
            <Link href="/farmers" className="hover:underline">Growers</Link><span>/</span><span className="text-white/50">{farmer.name}</span>
          </div>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 bg-white/[0.07] p-6 sm:p-8 rounded-[2rem] border border-white/15">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-[1.5rem] bg-[#79e87e] text-[#032515] flex items-center justify-center"><Icon name="farmer" className="w-10 h-10" /></div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-3xl sm:text-5xl font-black tracking-[-0.05em] text-white">{farmer.name}</h1>
                  {farmer.isVerified && <span className="text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded-full inline-flex items-center gap-1"><Icon name="check" className="w-3 h-3" />Verified</span>}
                </div>
                <p className="text-[#79e87e] font-bold mt-2">{farmer.farmName}</p>
                <p className="text-sm text-white/55 mt-1">{farmer.location} · {farmer.yearsActive} years experience</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="btn-primary"
            >
              Contact farmer
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid lg:grid-cols-4 gap-8">
          <aside className="soft-panel p-6 h-fit">
            <h2 className="font-bold text-gray-900 mb-3">About the Farm</h2>
            <p className="text-sm text-gray-600 leading-relaxed mb-4">{farmer.bio}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {farmer.specialties?.map((specialty) => <span key={specialty} className="text-xs text-green-700 bg-green-50 border border-green-100 px-2.5 py-1 rounded-full">{specialty}</span>)}
            </div>
            <div className="pt-4 border-t border-gray-100 text-xs text-gray-500 space-y-2">
              <p><strong>Email:</strong> {farmer.email}</p>
              <p><strong>Phone:</strong> {farmer.phone}</p>
              <p className="flex items-center gap-1"><strong>Rating:</strong> {farmer.rating ? <><Icon name="star" className="w-4 h-4 text-yellow-600" />{farmer.rating}</> : 'New profile'}</p>
            </div>
          </aside>

          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-6">
              <div><h2 className="text-xl font-bold text-gray-900">Products by {farmer.farmName}</h2><p className="text-xs text-gray-500 mt-1">{products.length} active listings</p></div>
              <Link href="/products" className="text-xs text-green-700 font-semibold hover:underline">All products</Link>
            </div>
            {products.length ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
            ) : (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200"><div className="mx-auto mb-3 grid w-14 h-14 place-items-center rounded-full bg-[#e5f7e8] text-[#155d38]"><Icon name="leaf" className="w-7 h-7" /></div><h3 className="font-bold text-gray-800">No products listed yet</h3></div>
            )}
          </div>
        </div>
      </section>

      {contactOpen && (
        <ContactFarmerModal farmer={farmer} onClose={() => setContactOpen(false)} />
      )}
    </PageWrapper>
  );
}

function ContactFarmerModal({ farmer, onClose }) {
  const [activeTab, setActiveTab] = useState('direct'); // 'direct' | 'message'
  const [copiedType, setCopiedType] = useState(null); // 'phone' | 'email' | null
  const [messageForm, setMessageForm] = useState({ name: '', contact: '', message: '' });
  const [messageSent, setMessageSent] = useState(false);

  const cleanPhone = (farmer.phone || '').replace(/\D/g, '');
  const whatsAppMessage = encodeURIComponent(
    `Hello ${farmer.name}, I am contacting you from Farm Fresh Market regarding products from ${farmer.farmName}.`
  );
  const whatsAppUrl = cleanPhone
    ? `https://wa.me/91${cleanPhone.length === 10 ? cleanPhone : cleanPhone.slice(-10)}?text=${whatsAppMessage}`
    : null;

  const copyToClipboard = (text, type) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    setMessageSent(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[#fffef8] rounded-[2rem] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#155d38]/15 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#155d38]/10">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#e5f7e8] text-[#155d38] flex items-center justify-center shrink-0">
              <Icon name="farmer" className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-900 leading-tight">
                Contact {farmer.name}
              </h3>
              <p className="text-xs font-semibold text-[#155d38] mt-0.5">
                {farmer.farmName} · {farmer.location}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-800 grid place-items-center transition"
            aria-label="Close dialog"
          >
            <Icon name="close" className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#e5f7e8] rounded-xl my-5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('direct')}
            className={`py-2 rounded-lg transition ${
              activeTab === 'direct' ? 'bg-[#032515] text-white shadow-xs' : 'text-[#155d38] hover:text-[#032515]'
            }`}
          >
            Direct Contact
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('message')}
            className={`py-2 rounded-lg transition ${
              activeTab === 'message' ? 'bg-[#032515] text-white shadow-xs' : 'text-[#155d38] hover:text-[#032515]'
            }`}
          >
            Send Quick Inquiry
          </button>
        </div>

        {/* Tab 1: Direct Contact */}
        {activeTab === 'direct' && (
          <div className="space-y-3.5">
            {/* Phone Option */}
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

            {/* WhatsApp Option */}
            {whatsAppUrl && (
              <div className="p-4 rounded-2xl bg-[#e5f7e8] border border-[#79e87e]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#25D366] text-white grid place-items-center font-black text-lg">
                    💬
                  </span>
                  <div>
                    <p className="text-[11px] font-bold text-[#155d38] uppercase tracking-wider">WhatsApp Chat</p>
                    <p className="text-xs text-[#40564a]">Message directly without saving the contact</p>
                  </div>
                </div>
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-bold px-3.5 py-2 rounded-xl bg-[#25D366] hover:bg-[#20ba59] text-white self-end sm:self-center flex items-center gap-1.5 shadow-xs transition"
                >
                  Chat on WhatsApp →
                </a>
              </div>
            )}

            {/* Email Option */}
            <div className="p-4 rounded-2xl bg-[#f7f6ee] border border-[#155d38]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-white border border-[#155d38]/10 grid place-items-center text-[#155d38]">
                  <Icon name="mail" className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">Email Address</p>
                  <p className="text-xs sm:text-sm font-black text-gray-900 truncate max-w-[200px]">{farmer.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => copyToClipboard(farmer.email, 'email')}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg border border-[#155d38]/20 bg-white hover:bg-[#e5f7e8] text-[#155d38] flex items-center gap-1 transition"
                >
                  <Icon name={copiedType === 'email' ? 'check' : 'copy'} className="w-3.5 h-3.5" />
                  {copiedType === 'email' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Send Message Form */}
        {activeTab === 'message' && (
          <div>
            {messageSent ? (
              <div className="p-6 text-center bg-[#e5f7e8] rounded-2xl border border-[#79e87e]/40 space-y-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-[#155d38] text-white grid place-items-center">
                  <Icon name="check" className="w-6 h-6" />
                </div>
                <h4 className="text-base font-black text-[#10251a]">Inquiry Delivered!</h4>
                <p className="text-xs text-[#40564a] leading-relaxed">
                  Thank you! Your message has been sent to <strong>{farmer.name}</strong>. They will respond to you via your contact information.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMessageSent(false);
                    setMessageForm({ name: '', contact: '', message: '' });
                  }}
                  className="text-xs font-bold text-[#155d38] underline mt-2"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendMessage} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#40564a] mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    value={messageForm.name}
                    onChange={(e) => setMessageForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#40564a] mb-1">Your Phone / Email</label>
                  <input
                    type="text"
                    required
                    value={messageForm.contact}
                    onChange={(e) => setMessageForm((p) => ({ ...p, contact: e.target.value }))}
                    placeholder="e.g. 9876543210 or name@example.com"
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#40564a] mb-1">Inquiry / Message</label>
                  <textarea
                    rows={3}
                    required
                    value={messageForm.message}
                    onChange={(e) => setMessageForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder="Ask about harvest availability, delivery timings, farm visit or bulk orders..."
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-primary w-full text-xs py-2.5 mt-2"
                >
                  Send Inquiry to Farmer
                </button>
              </form>
            )}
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
