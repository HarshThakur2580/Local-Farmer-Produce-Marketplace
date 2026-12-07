'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import ProductCard from '@/components/ProductCard';
import ContactFarmerModal from '@/components/ContactFarmerModal';
import Icon from '@/components/Icon';
import Loader from '@/components/Loader';

export default function FarmerProfilePage() {
  const { id } = useParams();
  const [farmer, setFarmer] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [contactOpen, setContactOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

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

  if (loading) return <PageWrapper><div className="min-h-[60vh] flex items-center justify-center"><Loader text="Loading farm profile..." /></div></PageWrapper>;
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
            <div className="flex flex-wrap gap-2.5">
              {farmer.isOwner && (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="btn-secondary"
                >
                  Edit farm profile
                </button>
              )}
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="btn-primary"
              >
                <Icon name="mail" className="w-4 h-4" /> Contact farmer
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid lg:grid-cols-4 gap-8">
          <aside className="soft-panel p-6 h-fit">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-bold text-gray-900">About the Farm</h2>
              {farmer.isOwner && (
                <button
                  type="button"
                  onClick={() => setEditOpen(true)}
                  className="text-xs font-bold text-[#155d38] bg-[#e5f7e8] hover:bg-[#155d38] hover:text-white px-2.5 py-1 rounded-lg transition"
                >
                  Edit
                </button>
              )}
            </div>
            <p className="text-sm text-gray-600 leading-relaxed mb-4">{farmer.bio}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {farmer.specialties?.map((specialty) => (
                <span key={specialty} className="text-xs text-green-700 bg-green-50 border border-green-100 px-2.5 py-1 rounded-full">
                  {specialty}
                </span>
              ))}
            </div>
            <div className="pt-4 border-t border-gray-100 text-xs text-gray-500 space-y-2">
              <p><strong>Email:</strong> {farmer.email}</p>
              <p><strong>Phone:</strong> {farmer.phone}</p>
              <p className="flex items-center gap-1">
                <strong>Rating:</strong>{' '}
                {farmer.rating > 0 ? (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                    <Icon name="star" className="w-4 h-4 fill-current" />
                    {Number(farmer.rating).toFixed(1)} / 5
                  </span>
                ) : (
                  'New profile (no ratings yet)'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="mt-5 w-full py-2.5 rounded-xl bg-[#e5f7e8] hover:bg-[#155d38] text-[#155d38] hover:text-white text-xs font-bold transition"
            >
              Send an inquiry to {farmer.farmName}
            </button>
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

      {editOpen && (
        <EditFarmModal
          farmer={farmer}
          onSaved={(updatedFarmer) => {
            setFarmer(updatedFarmer);
            setProducts((prev) =>
              prev.map((p) => ({ ...p, farmerName: updatedFarmer.farmName, location: updatedFarmer.location }))
            );
            setEditOpen(false);
          }}
          onClose={() => setEditOpen(false)}
        />
      )}
    </PageWrapper>
  );
}

function EditFarmModal({ farmer, onSaved, onClose }) {
  const [form, setForm] = useState({
    farmName: farmer.farmName || '',
    location: farmer.location || '',
    bio: farmer.bio || '',
    specialties: (farmer.specialties || []).join(', '),
    yearsActive: String(farmer.yearsActive ?? 0),
    phone: farmer.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/farmers/${farmer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          yearsActive: Number(form.yearsActive),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Unable to save farm changes.');
        return;
      }
      onSaved(data.farmer);
    } catch {
      setError('Network error while saving farm profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#fffef8] rounded-[2rem] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#155d38]/15 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-[#155d38]/10 mb-5">
          <div>
            <h3 className="text-xl font-black text-gray-900">Edit About the Farm</h3>
            <p className="text-xs text-gray-500 mt-0.5">Changes update your public farm profile and product cards.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 grid place-items-center text-gray-500"
            aria-label="Close"
          >
            <Icon name="close" className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Farm Name *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={form.farmName}
                onChange={(e) => setForm((p) => ({ ...p, farmName: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Location *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={form.location}
                onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#40564a] mb-1">About the Farm (Bio) *</label>
            <textarea
              rows={4}
              required
              minLength={20}
              maxLength={1500}
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
              placeholder="Tell customers about your growing methods, organic practices, and farm story (at least 20 characters)..."
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#40564a] mb-1">Specialties (comma-separated)</label>
            <input
              type="text"
              value={form.specialties}
              onChange={(e) => setForm((p) => ({ ...p, specialties: e.target.value }))}
              placeholder="e.g. Organic Vegetables, Seasonal Fruits, Leafy Greens"
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Years of Experience *</label>
              <input
                type="number"
                required
                min={0}
                max={100}
                step={1}
                value={form.yearsActive}
                onChange={(e) => setForm((p) => ({ ...p, yearsActive: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Contact Phone *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#155d38]/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary text-xs px-5 py-2.5 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save Farm Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
