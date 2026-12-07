'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Icon from '@/components/Icon';
import Loader from '@/components/Loader';
import EditProductModal from '@/components/EditProductModal';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

export default function ProductCard({ product: initialProduct, onProductUpdated, onProductDeleted }) {
  const { addToCart, cartItems } = useCart();
  const { user } = useAuth();
  const [product, setProduct] = useState(initialProduct);
  const [deleted, setDeleted] = useState(false);
  const canShop = user?.accountType === 'customer';
  const isOwner = Boolean(user?.accountType === 'farmer' && product.ownerId && user.id && product.ownerId === user.id);
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [reviewsOpen, setReviewsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [liveRating, setLiveRating] = useState(Number(product.rating || 0));
  const [liveReviewsCount, setLiveReviewsCount] = useState(Number(product.reviews || product.reviewsCount || 0));

  if (deleted) return null;

  const cartItem = cartItems?.find((item) => item.id === product.id);
  const currentQuantity = cartItem ? cartItem.quantity : 0;
  const reachedStockLimit = Number.isFinite(product.stock) && currentQuantity >= product.stock;

  const handleAddToCart = (event) => {
    event.preventDefault();
    if (!canShop || product.stock <= 0 || reachedStockLimit) return;
    addToCart(product, 1);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 1000);
  };

  return (
    <>
      <div className="uiverse-3d-parent">
      <article className="uiverse-3d-card group rounded-[1.75rem] border border-[#155d38]/15 bg-[#fffef8] shadow-[0_18px_45px_rgba(9,65,38,0.07)] flex flex-col">
        <div className="relative h-52 rounded-t-[1.75rem] overflow-hidden bg-[#e5f7e8]">
          {product.image && !imgError ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              unoptimized
              loading="eager"
              sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
              onError={() => setImgError(true)}
              className="object-cover group-hover:scale-105 duration-700"
            />
          ) : (
            <div className="w-full h-full grid place-items-center text-[#155d38]" aria-hidden="true">
              <Icon name="leaf" className="w-16 h-16" strokeWidth={1.25} />
            </div>
          )}
          <div className="absolute inset-x-0 top-0 p-3 flex items-start justify-between gap-2">
            <span className="rounded-full bg-[#fffef8]/95 px-3 py-1 text-xs font-black text-[#155d38] shadow-sm">
              {product.category}
            </span>
            {Number.isFinite(product.stock) && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold text-white ${
                  product.stock <= 0 ? 'bg-rose-600/95' : product.stock <= 10 ? 'bg-amber-600/95' : 'bg-[#032515]/90'
                }`}
              >
                {product.stock <= 0 ? 'Out of stock' : `${product.stock} left`}
              </span>
            )}
          </div>
        </div>

        <div className="uiverse-3d-layer p-5 flex-1 flex flex-col">
          <div className="flex-1">
            <div className="flex items-center justify-between gap-2 mb-2">
              {product.isOrganic ? (
                <p className="text-[0.7rem] font-black uppercase tracking-[0.14em] text-[#f4511e]">
                  Naturally grown
                </p>
              ) : (
                <span />
              )}

              {/* Interactive Rating Pill */}
              <button
                type="button"
                onClick={() => setReviewsOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200/80 px-2.5 py-0.5 text-xs font-bold text-amber-800 transition"
                title="View reviews and rate this product"
              >
                <Icon
                  name="star"
                  className={`w-3.5 h-3.5 text-amber-500 ${liveRating > 0 ? 'fill-current' : ''}`}
                />
                {liveRating > 0 ? (
                  <>
                    <span>{liveRating.toFixed(1)}</span>
                    <span className="text-[10px] text-amber-700/75 font-semibold">({liveReviewsCount})</span>
                  </>
                ) : (
                  <span className="text-[11px]">Rate</span>
                )}
              </button>
            </div>

            <h3 className="text-xl font-black tracking-[-0.035em] text-[#10251a]">{product.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#607068] line-clamp-2">{product.description}</p>
            {product.farmerName && (
              <div className="mt-4 text-xs font-semibold text-[#40564a] flex items-center justify-between gap-2">
                {product.farmerId ? (
                  <Link href={`/farmers/${product.farmerId}`} className="hover:text-[#155d38] hover:underline truncate">
                    {product.farmerName} {product.location ? `· ${product.location}` : ''}
                  </Link>
                ) : (
                  <span className="truncate">{product.farmerName}</span>
                )}
              </div>
            )}
          </div>

          <div className="uiverse-3d-layer-high mt-5 pt-4 border-t border-[#155d38]/10 flex items-center justify-between gap-3">
            <div>
              <span className="text-2xl font-black tracking-[-0.04em] text-[#155d38]">
                ₹{Number(product.price).toFixed(2)}
              </span>
              <span className="text-xs text-[#607068] ml-1">/ {product.unit}</span>
            </div>
            {canShop ? (
              <button
                onClick={handleAddToCart}
                disabled={product.stock <= 0 || reachedStockLimit}
                className={`min-h-11 rounded-full px-4 text-xs font-black transition ${
                  product.stock <= 0 || reachedStockLimit
                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                    : addedAnimation
                    ? 'bg-[#155d38] text-white'
                    : 'bg-[#79e87e] text-[#032515] hover:bg-[#98f29c]'
                }`}
                aria-label={`Add ${product.name} to cart`}
              >
                {product.stock <= 0
                  ? 'Sold out'
                  : reachedStockLimit
                  ? `Max (${currentQuantity})`
                  : addedAnimation
                  ? 'Added'
                  : currentQuantity > 0
                  ? `Add more (${currentQuantity})`
                  : 'Add to cart'}
              </button>
            ) : !user ? (
              <Link
                href="/login"
                className="min-h-11 rounded-full border border-[#155d38]/20 px-4 grid place-items-center text-xs font-black text-[#155d38] hover:bg-[#e5f7e8]"
              >
                Sign in to buy
              </Link>
            ) : isOwner ? (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className={`min-h-11 rounded-full px-4 text-xs font-black transition ${
                  product.stock <= 0
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-[#032515] text-white hover:bg-[#155d38]'
                }`}
              >
                {product.stock <= 0 ? 'Restock now' : 'Edit / Restock'}
              </button>
            ) : (
              <span className="min-h-11 rounded-full bg-[#f4511e]/10 px-4 grid place-items-center text-xs font-black text-[#b63814]">
                Seller view
              </span>
            )}
          </div>
        </div>
      </article>
      </div>

      {reviewsOpen && (
        <ProductReviewsModal
          product={product}
          user={user}
          liveRating={liveRating}
          liveReviewsCount={liveReviewsCount}
          onRatingUpdated={(nextRating, nextCount) => {
            setLiveRating(nextRating);
            setLiveReviewsCount(nextCount);
          }}
          onClose={() => setReviewsOpen(false)}
        />
      )}

      {editOpen && (
        <EditProductModal
          product={product}
          onSaved={(updated) => {
            setProduct(updated);
            setImgError(false);
            onProductUpdated?.(updated);
          }}
          onDeleted={(id) => {
            setDeleted(true);
            onProductDeleted?.(id);
          }}
          onClose={() => setEditOpen(false)}
        />
      )}
    </>
  );
}

function ProductReviewsModal({ product, user, liveRating, liveReviewsCount, onRatingUpdated, onClose }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStars, setSelectedStars] = useState(5);
  const [hoverStars, setHoverStars] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/reviews?productId=${encodeURIComponent(product.id)}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setReviews(data.reviews || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [product.id, onClose]);

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          rating: selectedStars,
          comment,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Unable to submit rating.');
        return;
      }
      setReviews((prev) => {
        const filtered = prev.filter((r) => r.id !== data.review.id && r.customerId !== data.review.customerId);
        return [data.review, ...filtered];
      });
      onRatingUpdated(data.rating, data.reviewsCount);
      setComment('');
      setSuccess('Your rating and review have been saved!');
    } catch {
      setError('Unable to connect to the server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportReview = async (reviewId) => {
    try {
      const res = await fetch('/api/reviews', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewId }),
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        setSuccess('Review flagged for administrator moderation.');
      }
    } catch {}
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
      <div className="bg-[#fffef8] rounded-[2rem] max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-[#155d38]/15 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#155d38]/10">
          <div>
            <h3 className="text-lg font-black text-gray-900">{product.name}</h3>
            <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                <Icon name="star" className={`w-4 h-4 ${liveRating > 0 ? 'fill-current' : ''}`} />
                {liveRating > 0 ? `${liveRating.toFixed(1)} / 5` : 'No ratings yet'}
              </span>
              <span>· {liveReviewsCount} {liveReviewsCount === 1 ? 'review' : 'reviews'}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 grid place-items-center text-gray-500"
            aria-label="Close reviews"
          >
            <Icon name="close" className="w-4 h-4" />
          </button>
        </div>

        {/* Submit Rating Form for Signed-in Users (except the listing's own farmer) */}
        <div className="my-5 p-4 rounded-2xl bg-[#f7f6ee] border border-[#155d38]/10">
          {!user ? (
            <div className="text-center py-2">
              <p className="text-xs text-gray-600 mb-2">Sign in to leave a star rating and review.</p>
              <Link href="/login" className="text-xs font-black text-[#155d38] underline">
                Sign in now
              </Link>
            </div>
          ) : product.ownerId && user.id && product.ownerId === user.id ? (
            <div className="text-center py-2 space-y-1">
              <p className="text-xs font-bold text-gray-700">This is your own product listing.</p>
              <p className="text-[11px] text-gray-500">
                Sign in with a customer account to test submitting ratings and reviews.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#10251a]">Rate this product</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverStars(star)}
                      onMouseLeave={() => setHoverStars(0)}
                      onClick={() => setSelectedStars(star)}
                      className="p-0.5 text-amber-500 transition hover:scale-110"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Icon
                        name="star"
                        className={`w-6 h-6 ${(hoverStars || selectedStars) >= star ? 'fill-current' : 'opacity-30'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
              {success && <p className="text-xs text-emerald-700 font-semibold">{success}</p>}

              <textarea
                rows={2}
                required
                minLength={3}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share freshness, taste, packaging, or delivery feedback..."
                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#155d38]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full text-xs py-2.5 disabled:opacity-60"
              >
                {submitting ? 'Saving review…' : `Submit ${selectedStars}-Star Rating`}
              </button>
            </form>
          )}
        </div>

        {/* Customer Reviews Feed */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400">Customer Reviews</h4>
          {loading ? (
            <Loader compact text="Loading reviews…" />
          ) : reviews.length === 0 ? (
            <p className="text-xs text-gray-400 py-6 text-center bg-gray-50 rounded-2xl">
              No reviews yet. Be the first customer to rate {product.name}!
            </p>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="p-3.5 rounded-2xl bg-white border border-gray-100 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">{rev.customerName}</span>
                    <div className="flex text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Icon key={i} name="star" className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-current' : 'opacity-25'}`} />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-400">
                      {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                    </span>
                    {user && (
                      <button
                        type="button"
                        onClick={() => handleReportReview(rev.id)}
                        className="text-[10px] font-semibold text-gray-400 hover:text-rose-600"
                        title="Flag review for admin moderation"
                      >
                        Report
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-gray-600 leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
