'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import Hero from '@/components/Hero';
import Features from '@/components/Features';
import HomeBanners from '@/components/HomeBanners';
import ProductCard from '@/components/ProductCard';
import DeliveryTimeline from '@/components/DeliveryTimeline';
import Icon from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

export default function Home() {
  const { user, isLoading: authLoading } = useAuth();
  const { cartCount, total } = useCart();
  const [data, setData] = useState(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    async function loadRoleHome() {
      try {
        if (user.accountType === 'farmer') {
          const response = await fetch('/api/account/overview', { cache: 'no-store' });
          const result = await response.json();
          if (!response.ok) throw new Error(result.message || 'Unable to load farmer workspace.');
          if (!cancelled) setData(result);
        } else {
          const [productsResponse, farmersResponse, overviewResponse] = await Promise.all([
            fetch('/api/products', { cache: 'no-store' }),
            fetch('/api/farmers', { cache: 'no-store' }),
            fetch('/api/account/overview', { cache: 'no-store' }),
          ]);
          const productsResult = await productsResponse.json();
          const farmersResult = await farmersResponse.json();
          const overviewResult = overviewResponse.ok ? await overviewResponse.json() : { orders: [], inquiries: [] };
          if (!productsResponse.ok || !farmersResponse.ok) throw new Error('Unable to load marketplace data.');
          if (!cancelled) {
            setData({
              products: (productsResult.products || []).slice(0, 4),
              productCount: (productsResult.products || []).length,
              farmerCount: (farmersResult.farmers || []).length,
              orders: overviewResult.orders || [],
              inquiries: overviewResult.inquiries || [],
            });
          }
        }
      } catch (requestError) {
        if (!cancelled) setError(requestError.message);
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    }

    loadRoleHome();
    return () => { cancelled = true; };
  }, [user]);

  if (authLoading) return <LoadingHome />;
  if (!user) return <PageWrapper><Hero /><Features /><HomeBanners /></PageWrapper>;
  if (dataLoading) return <LoadingHome text={`Preparing your ${user.accountType} home`} />;
  if (user.accountType === 'farmer') return <FarmerHome user={user} overview={data} error={error} />;
  return <CustomerHome user={user} marketplace={data} cartCount={cartCount} total={total} error={error} />;
}

function LoadingHome({ text = 'Loading your marketplace' }) {
  return (
    <PageWrapper>
      <div className="min-h-[65vh] bg-[#032515] text-white grid place-items-center px-4">
        <div className="text-center">
          <span className="inline-block w-10 h-10 rounded-full border-2 border-[#79e87e] border-t-transparent animate-spin" />
          <p className="mt-4 text-sm text-white/60">{text}…</p>
        </div>
      </div>
    </PageWrapper>
  );
}

function CustomerHome({ user, marketplace, cartCount, total, error }) {
  const products = marketplace?.products || [];
  const [orders, setOrders] = useState(marketplace?.orders || []);
  const [reportingOrderId, setReportingOrderId] = useState(null);
  const [issueText, setIssueText] = useState('');
  const [issueStatus, setIssueStatus] = useState('');

  const handleReportIssue = async (e) => {
    e.preventDefault();
    if (!reportingOrderId || !issueText.trim()) return;
    try {
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: reportingOrderId, complaintNotes: issueText.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === reportingOrderId
              ? { ...o, complaintStatus: 'Open', complaintNotes: issueText.trim() }
              : o
          )
        );
        setReportingOrderId(null);
        setIssueText('');
        setIssueStatus('Your order issue has been sent to the Super Admin support queue.');
      } else {
        setIssueStatus(data.message || 'Could not submit issue.');
      }
    } catch {
      setIssueStatus('Unable to connect to the server.');
    }
  };

  return (
    <PageWrapper>
      <section className="listing-hero px-4 py-16 sm:py-20">
        <div className="section-wrap grid lg:grid-cols-[1.25fr_0.75fr] gap-6">
          <div className="rounded-[2.25rem] border border-white/15 bg-white/[0.06] p-7 sm:p-10">
            <span className="eyebrow text-[#79e87e]">Customer home</span>
            <h1 className="section-title mt-6">
              Welcome back, <span className="text-[#79e87e]">{firstName(user.fullName)}</span>.
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-white/65">
              Discover what nearby farmers have just harvested, track your orders, and rate your favourite products.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn-primary">Shop product</Link>
              <Link href="/farmers" className="btn-secondary">Meet growers</Link>
            </div>
          </div>
          <Link href="/cart" className="rounded-[2.25rem] bg-[#f4511e] p-7 sm:p-9 flex flex-col justify-between min-h-72 hover:-translate-y-1 transition">
            <div className="flex items-center justify-between"><span className="eyebrow">Your cart</span><Icon name="cart" className="w-8 h-8" /></div>
            <div>
              <p className="text-5xl font-black tracking-[-0.06em]">{cartCount}</p>
              <p className="text-lg font-bold mt-1">{cartCount === 1 ? 'item ready' : 'items ready'}</p>
              <p className="mt-3 text-white/70">Current total: ₹{total.toFixed(2)}</p>
            </div>
          </Link>
        </div>
      </section>

      <MarketplaceSection
        error={error}
        products={products}
        productCount={marketplace?.productCount || 0}
        farmerCount={marketplace?.farmerCount || 0}
      />

      {/* Customer Recent Orders & Order Tracking */}
      {orders.length > 0 && (
        <section className="section-wrap pb-20">
          <div className="soft-panel p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <span className="eyebrow text-[#155d38]">Order tracking</span>
                <h2 className="text-2xl sm:text-3xl font-black tracking-[-0.04em] mt-3">Your recent orders</h2>
              </div>
              <span className="text-xs font-bold text-[#155d38] bg-[#e5f7e8] px-3 py-1.5 rounded-full">
                {orders.length} {orders.length === 1 ? 'order' : 'orders'}
              </span>
            </div>

            {issueStatus && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                {issueStatus}
              </div>
            )}

            <div className="space-y-3">
              {orders.map((ord) => {
                const statusLabel = ord.status
                  ? ord.status.charAt(0).toUpperCase() + ord.status.slice(1)
                  : 'Pending';
                return (
                  <div key={ord.id} className="p-4 sm:p-5 rounded-2xl bg-[#f7f6ee] border border-[#155d38]/10 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black text-gray-900">#{ord.id.slice(-8).toUpperCase()}</span>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-[#155d38]/15 text-[#155d38]">
                            {statusLabel}
                          </span>
                          {ord.paymentMethod && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                              {ord.paymentMethod}
                            </span>
                          )}
                          {ord.complaintStatus && (
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                              Issue: {ord.complaintStatus}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-600">
                          {(ord.items || []).map((it) => `${it.name} ×${it.quantity}`).join(', ')}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {new Date(ord.createdAt).toLocaleString('en-IN')} · {ord.deliveryAddress || 'Standard delivery'}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <span className="text-base font-black text-[#155d38]">₹{Number(ord.total || 0).toFixed(2)}</span>
                        {!ord.complaintStatus && ord.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => {
                              setReportingOrderId(ord.id);
                              setIssueText('');
                            }}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 transition"
                          >
                            Report issue
                          </button>
                        )}
                      </div>
                    </div>

                    <DeliveryTimeline
                      status={ord.status}
                      statusHistory={ord.statusHistory}
                      deliverySlot={ord.deliverySlot}
                      createdAt={ord.createdAt}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {reportingOrderId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-100">
                <h3 className="text-lg font-bold text-gray-900 mb-1">Report an Order Issue</h3>
                <p className="text-xs text-gray-500 mb-4">
                  Describe the issue with your delivery or product quality. Our admin team will review and resolve it.
                </p>
                <form onSubmit={handleReportIssue} className="space-y-4">
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    value={issueText}
                    onChange={(e) => setIssueText(e.target.value)}
                    placeholder="e.g. Missing item or damaged packaging..."
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs focus:ring-2 focus:ring-green-500 focus:outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReportingOrderId(null)}
                      className="px-4 py-2 border rounded-xl text-xs font-semibold text-gray-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold"
                    >
                      Submit Issue
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </section>
      )}
    </PageWrapper>
  );
}

function MarketplaceSection({ error, products, productCount, farmerCount }) {
  return (
    <section className="section-wrap py-16 sm:py-20">
      {error && <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
      <div className="grid sm:grid-cols-2 gap-4 mb-14">
        <Stat value={productCount} label="Available harvests" tone="orange" />
        <Stat value={farmerCount} label="Grower profiles" tone="green" />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <span className="eyebrow text-[#155d38]">Recently published</span>
          <h2 className="text-3xl sm:text-5xl font-black tracking-[-0.055em] mt-4">Fresh from the field</h2>
        </div>
        <Link href="/products" className="btn-secondary text-[#155d38] self-start">View full market</Link>
      </div>
      {products.length ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      ) : (
        <EmptyState text="No farmers have published products yet." />
      )}
    </section>
  );
}

function FarmerHome({ user, overview, error }) {
  const products = overview?.products || [];
  const orders = overview?.orders || [];
  const stats = overview?.stats || { products: 0, activeProducts: 0, totalStock: 0, unreadInquiries: 0 };
  const [inquiries, setInquiries] = useState(overview?.inquiries || []);
  const [replyTargetId, setReplyTargetId] = useState(null);
  const [replyText, setReplyText] = useState('');

  const handleSaveReply = async (inquiryId) => {
    try {
      const res = await fetch('/api/inquiries', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inquiryId, status: 'Replied', farmerReply: replyText.trim() || 'Marked as replied.' }),
      });
      const data = await res.json();
      if (res.ok && data.inquiry) {
        setInquiries((prev) => prev.map((inq) => (inq.id === inquiryId ? data.inquiry : inq)));
        setReplyTargetId(null);
        setReplyText('');
      }
    } catch {}
  };

  return (
    <PageWrapper>
      <section className="listing-hero px-4 py-16 sm:py-20">
        <div className="section-wrap">
          <span className="eyebrow text-[#79e87e]">Grower workspace</span>
          <div className="mt-6 grid lg:grid-cols-[1fr_auto] gap-8 items-end">
            <div>
              <h1 className="section-title max-w-4xl">
                Grow your market, <span className="text-[#f4511e]">{firstName(user.fullName)}</span>.
              </h1>
              <p className="mt-5 text-lg text-white/65 max-w-2xl">
                Manage your farm story, publish available harvests, respond to customer inquiries, and track incoming orders.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/products/new" className="btn-primary">Add product</Link>
              <Link href={overview?.farmer?.id ? `/farmers/${overview.farmer.id}` : '/farmers/new'} className="btn-secondary">
                {overview?.farmer ? 'View farm profile' : 'Create farm profile'}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section-wrap py-16 sm:py-20 space-y-14">
        {error && <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat value={stats.products} label="Total listings" tone="green" />
          <Stat value={stats.activeProducts} label="Active harvests" tone="orange" />
          <Stat value={stats.totalStock} label="Units in stock" tone="green" />
          <Stat value={inquiries.filter((i) => i.status === 'Unread').length} label="Unread inquiries" tone="orange" />
        </div>

        {!overview?.farmer && (
          <div className="rounded-[2rem] border border-[#f4511e]/25 bg-[#f4511e] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.16em] text-white/65">First step</p>
              <h2 className="text-2xl font-black mt-2">Tell customers about your farm</h2>
              <p className="text-white/70 mt-2">A complete profile builds trust and enables customer inquiries.</p>
            </div>
            <Link href="/farmers/new" className="btn-secondary shrink-0">Create profile</Link>
          </div>
        )}

        {/* Customer Inquiries Inbox */}
        <div className="soft-panel p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <span className="eyebrow text-[#155d38]">Direct messages</span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-[-0.04em] mt-3">Customer inquiries inbox</h2>
            </div>
            <span className="text-xs font-bold text-[#155d38] bg-[#e5f7e8] px-3 py-1.5 rounded-full">
              {inquiries.length} total
            </span>
          </div>

          {inquiries.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center bg-[#f7f6ee] rounded-2xl">
              No customer inquiries yet. When buyers click &ldquo;Contact farmer&rdquo; on your profile, their messages appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div key={inq.id} className="p-4 rounded-2xl bg-[#f7f6ee] border border-[#155d38]/10 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-gray-900">{inq.senderName}</span>
                      <span className="text-xs text-[#155d38] font-semibold bg-white px-2.5 py-0.5 rounded-full border border-[#155d38]/15">
                        {inq.subject}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          inq.status === 'Unread'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {inq.status}
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-400">
                      {new Date(inq.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-gray-700 leading-relaxed">{inq.message}</p>
                  <p className="text-xs text-gray-500">
                    <strong>Contact:</strong> {inq.senderContact}
                  </p>

                  {inq.farmerReply && (
                    <div className="text-xs bg-emerald-50 border border-emerald-100 text-emerald-900 p-3 rounded-xl">
                      <strong>Your note/reply:</strong> {inq.farmerReply}
                    </div>
                  )}

                  {replyTargetId === inq.id ? (
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Add reply note (e.g. Called customer, confirmed harvest tomorrow)..."
                        className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveReply(inq.id)}
                        className="px-4 py-2 rounded-xl bg-[#155d38] text-white text-xs font-bold"
                      >
                        Mark Replied
                      </button>
                      <button
                        type="button"
                        onClick={() => setReplyTargetId(null)}
                        className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-600"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    inq.status === 'Unread' && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyTargetId(inq.id);
                          setReplyText('');
                        }}
                        className="text-xs font-bold text-[#155d38] hover:underline"
                      >
                        Reply / Mark as handled →
                      </button>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Incoming Orders for Farmer */}
        {orders.length > 0 && (
          <div className="soft-panel p-6 sm:p-8">
            <h2 className="text-2xl font-black tracking-[-0.04em] mb-4">Recent customer orders</h2>
            <div className="space-y-4">
              {orders.map((ord) => (
                <div key={ord.id} className="p-4 sm:p-5 rounded-2xl bg-[#f7f6ee] border border-[#155d38]/10 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-black text-gray-900">
                        Order #{ord.id.slice(-8).toUpperCase()} · {ord.customerName || 'Customer'}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">
                        {(ord.items || []).map((it) => `${it.name} ×${it.quantity}`).join(', ')}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {ord.deliveryAddress} · {ord.deliverySlot}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-black text-[#155d38]">₹{Number(ord.total || 0).toFixed(2)}</span>
                      <p className="text-[11px] font-bold uppercase text-gray-500 mt-0.5">{ord.status}</p>
                    </div>
                  </div>
                  <DeliveryTimeline
                    status={ord.status}
                    statusHistory={ord.statusHistory}
                    deliverySlot={ord.deliverySlot}
                    createdAt={ord.createdAt}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <span className="eyebrow text-[#155d38]">Your catalogue</span>
              <h2 className="text-3xl sm:text-5xl font-black tracking-[-0.055em] mt-4">Recent listings</h2>
            </div>
            <Link href="/products" className="btn-secondary text-[#155d38] hidden sm:inline-flex">Public market</Link>
          </div>
          {products.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {products.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          ) : (
            <EmptyState text="You have not published any products yet." actionHref="/products/new" actionLabel="Add first product" />
          )}
        </div>
      </section>
    </PageWrapper>
  );
}

function Stat({ value, label, tone }) {
  const accent = tone === 'orange' ? 'bg-[#f4511e] text-white' : 'bg-[#e5f7e8] text-[#10251a]';
  return (
    <div className={`${accent} rounded-[2rem] p-6 sm:p-8`}>
      <p className="text-5xl font-black tracking-[-0.06em]">{value}</p>
      <p className="mt-2 font-bold opacity-70">{label}</p>
    </div>
  );
}

function EmptyState({ text, actionHref, actionLabel }) {
  return (
    <div className="soft-panel text-center py-14 px-5">
      <span className="inline-grid place-items-center w-14 h-14 rounded-full bg-[#e5f7e8] text-[#155d38]">
        <Icon name="leaf" className="w-7 h-7" />
      </span>
      <p className="mt-4 text-[#607068]">{text}</p>
      {actionHref && <Link href={actionHref} className="btn-primary mt-6">{actionLabel}</Link>}
    </div>
  );
}

function firstName(name = '') { return name.trim().split(' ')[0] || 'there'; }
