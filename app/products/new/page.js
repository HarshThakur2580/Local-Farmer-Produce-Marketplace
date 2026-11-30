'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import Icon from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';

const initialForm = { name: '', description: '', price: '', unit: 'kg', category: '', stock: '', isOrganic: false, image: '', imageFileId: '' };

const FALLBACK_CATEGORIES = [
  'Cash & Commercial Crops',
  'Dairy, Poultry & Livestock',
  'Fruits',
  'Grains',
  'Vegetables',
];

const PRESET_IMAGES = [
  { label: 'Tomatoes', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80' },
  { label: 'Apples', url: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=800&q=80' },
  { label: 'Carrots', url: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=800&q=80' },
  { label: 'Onions', url: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=800&q=80' },
  { label: 'Leafy Greens', url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80' },
  { label: 'Potatoes', url: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80' },
];

export default function NewProductPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [categoryOptions, setCategoryOptions] = useState(FALLBACK_CATEGORIES);
  const [imageMode, setImageMode] = useState('upload'); // 'upload' | 'url'
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadNote, setUploadNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [approvalNotice, setApprovalNotice] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/categories', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const names = (data?.categories || []).map((c) => c.name).filter(Boolean);
        if (names.length > 0) {
          setCategoryOptions(names);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, WebP, GIF).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image file is too large. Please select an image under 5MB.');
      return;
    }

    setUploadingImage(true);
    setError('');
    setUploadNote('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Unable to upload image.');
        return;
      }

      setForm((prev) => ({ ...prev, image: data.url, imageFileId: data.fileId || '' }));
      setUploadNote(`Uploaded to ImageKit.io (${data.filename})`);
    } catch (uploadError) {
      console.error('Upload error:', uploadError);
      setError('Unable to upload image to server.');
    } finally {
      setUploadingImage(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setApprovalNotice('');
    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock) }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.message || 'Unable to create product.'); return; }

      if (data.requiresApproval) {
        setApprovalNotice('Product submitted! It is awaiting Super Admin approval in the Approvals Hub before appearing publicly.');
        setForm(initialForm);
        setUploadNote('');
        return;
      }

      router.push('/products');
      router.refresh();
    } catch (requestError) {
      console.error(requestError);
      setError('Unable to connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper>
      <section className="auth-shell flex items-center justify-center">
        <div className="w-full max-w-6xl grid lg:grid-cols-[1.05fr_0.95fr] gap-5 items-stretch">
          <div className="auth-card p-6 sm:p-10 order-1">
            <Link href="/products" className="text-sm font-black text-[#155d38] hover:underline">Back to market</Link>
            <div className="mt-7"><span className="eyebrow text-[#155d38]">New harvest</span><h1 className="text-3xl sm:text-5xl font-black tracking-[-0.055em] mt-5">Publish fresh product</h1><p className="text-[#607068] mt-3 mb-8">Add a live listing customers can discover in the marketplace.</p></div>

            {isLoading ? <Loading /> : !user ? <AccessNotice text="Please sign in before adding a product." /> : user.accountType !== 'farmer' ? <AccessNotice text="Only farmer accounts can publish products." /> : (
              <form onSubmit={submit} className="space-y-5">
                {error && <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-700 flex gap-2"><Icon name="warning" className="w-5 h-5 shrink-0" />{error}</div>}
                {approvalNotice && (
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-sm text-emerald-800 flex gap-2">
                    <Icon name="check" className="w-5 h-5 shrink-0" />
                    <span>{approvalNotice}</span>
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Product name">
                    <input name="name" value={form.name} onChange={update} required minLength={2} maxLength={120} className="input" />
                  </Field>
                  <Field label="Category">
                    <select name="category" value={form.category} onChange={update} required className="input bg-white">
                      <option value="">Select a category…</option>
                      {categoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <Field label="Description"><textarea name="description" value={form.description} onChange={update} required minLength={10} maxLength={1000} rows={4} className="input" /></Field>
                <div className="grid sm:grid-cols-3 gap-4"><Field label="Price (₹)"><input name="price" value={form.price} onChange={update} required type="number" min="0.01" step="0.01" className="input" /></Field><Field label="Selling unit"><input name="unit" value={form.unit} onChange={update} required maxLength={40} placeholder="kg, bunch, dozen" className="input" /></Field><Field label="Stock quantity"><input name="stock" value={form.stock} onChange={update} required type="number" min="0" step="1" className="input" /></Field></div>

                {/* Product Photo Upload (stored in public/uploads/products/) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="block text-sm font-bold text-[#40564a]">Product photo</span>
                    <div className="flex items-center gap-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setImageMode('upload')}
                        className={`px-2.5 py-1 rounded-lg font-bold transition ${
                          imageMode === 'upload' ? 'bg-[#155d38] text-white' : 'text-gray-500 hover:text-gray-800'
                        }`}
                      >
                        Upload file
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageMode('url')}
                        className={`px-2.5 py-1 rounded-lg font-bold transition ${
                          imageMode === 'url' ? 'bg-[#155d38] text-white' : 'text-gray-500 hover:text-gray-800'
                        }`}
                      >
                        Image URL
                      </button>
                    </div>
                  </div>

                  {form.image ? (
                    <div className="space-y-1.5">
                      <div className="relative h-44 rounded-2xl overflow-hidden border border-[#155d38]/20 bg-[#f7f6ee] group">
                        <Image
                          src={form.image}
                          alt="Product preview"
                          fill
                          unoptimized
                          className="object-cover"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setForm((p) => ({ ...p, image: '', imageFileId: '' }));
                            setUploadNote('');
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition"
                        >
                          Remove photo
                        </button>
                        </div>
                      </div>
                      {uploadNote && (
                        <p className="text-[11px] font-mono text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg">
                          ✓ {uploadNote}
                        </p>
                      )}
                    </div>
                  ) : imageMode === 'upload' ? (
                    <label className="border-2 border-dashed border-[#155d38]/25 hover:border-[#155d38] rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer bg-[#fffef8] hover:bg-[#e5f7e8]/40 transition text-center group">
                      <div className="w-12 h-12 rounded-full bg-[#e5f7e8] text-[#155d38] grid place-items-center mb-2 group-hover:scale-110 transition">
                        <Icon name="download" className="w-6 h-6 rotate-180" />
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-gray-800">
                        {uploadingImage ? 'Uploading image to ImageKit.io…' : 'Click to upload product photo'}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-1">
                        PNG, JPG, WebP, or GIF up to 5MB · Stored on ImageKit.io Cloud CDN
                      </p>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileUpload}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div>
                      <input
                        type="url"
                        name="image"
                        value={form.image}
                        onChange={update}
                        placeholder="https://images.unsplash.com/..."
                        className="input"
                      />
                    </div>
                  )}

                  {!form.image && (
                    <div className="pt-1">
                      <p className="text-[11px] font-semibold text-gray-400 mb-1.5">Or choose a quick preset:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {PRESET_IMAGES.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setForm((p) => ({ ...p, image: preset.url }))}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#e5f7e8] text-[#155d38] hover:bg-[#155d38] hover:text-white transition"
                          >
                            + {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-3 rounded-2xl bg-[#e5f7e8] p-4 text-sm font-bold text-[#40564a]"><input name="isOrganic" type="checkbox" checked={form.isOrganic} onChange={update} className="w-4 h-4 accent-[#155d38]" /><Icon name="organic" className="w-5 h-5 text-[#155d38]" />Organically grown</label>
                <button disabled={submitting || uploadingImage} className="btn-primary w-full disabled:opacity-60">{submitting ? 'Publishing…' : 'Publish product'}</button>
              </form>
            )}
          </div>

          <aside className="relative min-h-[32rem] lg:min-h-0 overflow-hidden rounded-[2.25rem] border border-white/15 order-2">
            <Image src="https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=1200&q=88" alt="Fresh vegetables prepared for a local market" fill priority sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#032515] via-[#032515]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9 text-white"><span className="grid w-12 h-12 place-items-center rounded-full bg-[#79e87e] text-[#032515]"><Icon name="package" className="w-6 h-6" /></span><h2 className="text-3xl font-black tracking-[-0.045em] mt-5">Turn today&apos;s harvest into today&apos;s listing.</h2><p className="text-white/65 mt-3">Clear details help customers understand exactly what is available.</p></div>
          </aside>
        </div>
      </section>
    </PageWrapper>
  );
}

function Field({ label, children }) { return <label className="block text-sm font-bold text-[#40564a] space-y-2"><span>{label}</span>{children}</label>; }
function Loading() { return <div className="py-12 text-center text-sm text-[#607068]">Checking your account…</div>; }
function AccessNotice({ text }) { return <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">{text} <Link href="/login" className="font-black underline">Sign in</Link></div>; }
