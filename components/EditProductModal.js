'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Icon from '@/components/Icon';

const QUICK_RESTOCK_STEPS = [10, 25, 50, 100];

const PRESET_IMAGES = [
  { label: 'Tomatoes', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80' },
  { label: 'Apples', url: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80' },
  { label: 'Carrots', url: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80' },
  { label: 'Onions', url: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=800&q=80' },
  { label: 'Leafy Greens', url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80' },
  { label: 'Potatoes', url: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80' },
];

export default function EditProductModal({ product, onSaved, onDeleted, onClose }) {
  const [form, setForm] = useState({
    name: product.name || '',
    category: product.category || '',
    description: product.description || '',
    price: String(product.price ?? ''),
    unit: product.unit || 'kg',
    stock: String(product.stock ?? 0),
    isOrganic: Boolean(product.isOrganic),
    status: product.status || 'active',
    image: product.image || '',
    imageFileId: product.imageFileId || '',
  });
  const [categoryOptions, setCategoryOptions] = useState(
    product.category ? [product.category] : ['Vegetables', 'Fruits', 'Grains']
  );
  const [imageMode, setImageMode] = useState('upload');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/categories', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const names = (data?.categories || []).map((c) => c.name).filter(Boolean);
        if (names.length > 0) {
          const merged = names.some((n) => n.toLowerCase() === (product.category || '').toLowerCase())
            ? names
            : [product.category, ...names].filter(Boolean);
          setCategoryOptions(merged);
        }
      })
      .catch(() => {});

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [product.category, onClose]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image (JPEG, PNG, WebP, GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5MB.');
      return;
    }

    setUploadingImage(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to upload image.');
        return;
      }
      setForm((prev) => ({ ...prev, image: data.url, imageFileId: data.fileId || '' }));
    } catch {
      setError('Network error while uploading image.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleQuickRestock = (delta) => {
    setForm((prev) => {
      const current = parseInt(prev.stock, 10) || 0;
      return { ...prev, stock: String(Math.max(0, current + delta)) };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          stock: parseInt(form.stock, 10),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to update product.');
        return;
      }
      onSaved?.(data.product);
      onClose();
    } catch {
      setError('Unable to connect to the server.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    try {
      const res = await fetch(`/api/products/${product.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Unable to delete listing.');
        return;
      }
      onDeleted?.(product.id);
      onClose();
    } catch {
      setError('Network error while deleting listing.');
    } finally {
      setDeleting(false);
    }
  };

  const currentStockNum = parseInt(form.stock, 10) || 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#fffef8] rounded-[2rem] max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#155d38]/15 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#155d38]/10 mb-5">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#155d38] bg-[#e5f7e8] px-2.5 py-0.5 rounded-full">
              Farmer Listing Manager
            </span>
            <h3 className="text-xl font-black text-gray-900 mt-1.5">Edit & Restock: {product.name}</h3>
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

          {/* Quick Restock Panel */}
          <div
            className={`p-4 rounded-2xl border ${
              currentStockNum <= 0
                ? 'bg-rose-50/70 border-rose-200'
                : 'bg-[#e5f7e8]/70 border-[#155d38]/15'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-black text-gray-900">
                {currentStockNum <= 0 ? 'Out of Stock — Add Fresh Inventory' : 'Inventory & Quick Restock'}
              </span>
              <span className="text-xs font-extrabold text-[#155d38]">
                {currentStockNum} {form.unit} available
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {QUICK_RESTOCK_STEPS.map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => handleQuickRestock(step)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#155d38]/20 hover:bg-[#155d38] hover:text-white text-xs font-bold text-[#155d38] transition"
                >
                  +{step} {form.unit}
                </button>
              ))}
              {currentStockNum > 0 && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, stock: '0' }))}
                  className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 hover:bg-rose-600 hover:text-white text-xs font-bold text-rose-700 transition ml-auto"
                >
                  Mark Out of Stock (0)
                </button>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Product Name *</label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Category *</label>
              <select
                required
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Price (₹) *</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Unit *</label>
              <input
                type="text"
                required
                maxLength={40}
                value={form.unit}
                onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#40564a] mb-1">Stock Qty *</label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={form.stock}
                onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#40564a] mb-1">Description *</label>
            <textarea
              rows={3}
              required
              minLength={10}
              maxLength={1000}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#155d38]"
            />
          </div>

          {/* Photo Replacement */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#40564a]">Product Photo</span>
              <div className="flex items-center gap-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setImageMode('upload')}
                  className={`px-2 py-0.5 rounded-md font-bold ${
                    imageMode === 'upload' ? 'bg-[#155d38] text-white' : 'text-gray-500'
                  }`}
                >
                  Upload (ImageKit)
                </button>
                <button
                  type="button"
                  onClick={() => setImageMode('url')}
                  className={`px-2 py-0.5 rounded-md font-bold ${
                    imageMode === 'url' ? 'bg-[#155d38] text-white' : 'text-gray-500'
                  }`}
                >
                  Image URL
                </button>
              </div>
            </div>

            {form.image && (
              <div className="relative h-36 rounded-2xl overflow-hidden border border-[#155d38]/20 bg-gray-50 group">
                <Image src={form.image} alt={form.name} fill unoptimized className="object-cover" />
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, image: '', imageFileId: '' }))}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold"
                  >
                    Remove / Change Photo
                  </button>
                </div>
              </div>
            )}

            {imageMode === 'upload' ? (
              <label className="block border-2 border-dashed border-[#155d38]/25 hover:border-[#155d38] rounded-xl p-3 text-center cursor-pointer bg-white transition">
                <span className="text-xs font-bold text-[#155d38]">
                  {uploadingImage ? 'Uploading new photo to ImageKit.io…' : form.image ? 'Click to replace photo' : 'Click to upload photo'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileUpload}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>
            ) : (
              <input
                type="url"
                value={form.image}
                onChange={(e) => setForm((p) => ({ ...p, image: e.target.value, imageFileId: '' }))}
                placeholder="https://images.unsplash.com/..."
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
            )}

            <div className="flex flex-wrap gap-1.5">
              {PRESET_IMAGES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, image: preset.url, imageFileId: '' }))}
                  className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#e5f7e8] text-[#155d38] hover:bg-[#155d38] hover:text-white transition"
                >
                  + {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Farmer Options: Organic + Pause/Active Listing */}
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#e5f7e8]/60 border border-[#155d38]/15 cursor-pointer text-xs font-bold text-[#10251a]">
              <input
                type="checkbox"
                checked={form.isOrganic}
                onChange={(e) => setForm((p) => ({ ...p, isOrganic: e.target.checked }))}
                className="w-4 h-4 accent-[#155d38]"
              />
              <span>Organically grown</span>
            </label>

            {(product.status === 'active' || product.status === 'inactive') && (
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-gray-50 border border-gray-200 cursor-pointer text-xs font-bold text-gray-800">
                <input
                  type="checkbox"
                  checked={form.status === 'active'}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.checked ? 'active' : 'inactive' }))}
                  className="w-4 h-4 accent-[#155d38]"
                />
                <span>{form.status === 'active' ? 'Visible in Market' : 'Paused (Hidden)'}</span>
              </label>
            )}
          </div>

          {/* Actions Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#155d38]/10">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  {deleting ? 'Deleting…' : 'Yes, Delete Listing'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-2 text-xs font-semibold text-gray-500"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold transition"
              >
                Delete Listing
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="btn-primary text-xs px-5 py-2.5 disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
