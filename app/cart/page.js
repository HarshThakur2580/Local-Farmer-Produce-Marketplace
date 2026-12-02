'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import PageWrapper from '@/components/PageWrapper';
import Icon from '@/components/Icon';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';

function loadRazorpayCheckoutScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CartPage() {
  const { user, isLoading: authLoading } = useAuth();
  const {
    cartItems,
    increaseQuantity,
    decreaseQuantity,
    updateQuantity,
    removeFromCart,
    clearCart,
    cartCount,
    subtotal,
    freeDeliveryThreshold,
    deliveryFee,
    total,
    maintenanceMode,
    isLoaded,
  } = useCart();

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [deliverySlot, setDeliverySlot] = useState('Tomorrow Morning (7AM - 10AM)');
  const [paymentMethod, setPaymentMethod] = useState('razorpay_upi'); // 'razorpay_upi' | 'razorpay' | 'cod'

  const openCheckoutModal = () => {
    setDeliveryAddress((prev) => prev || user?.location || '');
    setContactPhone((prev) => prev || user?.phone || '');
    setCheckoutError('');
    setCheckoutModalOpen(true);
  };

  if (!isLoaded || authLoading) {
    return (
      <PageWrapper>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Icon name="cart" className="w-10 h-10 text-[#79e87e] animate-pulse" />
            <p className="text-sm text-gray-500">Loading your cart...</p>
          </div>
        </div>
      </PageWrapper>
    );
  }

  if (!user) {
    return (
      <PageWrapper>
        <div className="min-h-[65vh] flex items-center justify-center px-4">
          <div className="soft-panel max-w-lg text-center p-8 sm:p-10">
            <div className="mx-auto mb-4 grid w-16 h-16 place-items-center rounded-full bg-[#e5f7e8] text-[#155d38]">
              <Icon name="cart" className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">Sign in to view your cart</h1>
            <p className="text-sm text-gray-500 mt-2 mb-6">
              Shopping carts are saved separately for each customer account.
            </p>
            <Link href="/login" className="btn-primary">Sign in</Link>
          </div>
        </div>
      </PageWrapper>
    );
  }

  if (user?.accountType === 'farmer') {
    return (
      <PageWrapper>
        <div className="min-h-[65vh] flex items-center justify-center px-4">
          <div className="soft-panel max-w-lg text-center p-8 sm:p-10">
            <div className="mx-auto mb-4 grid w-16 h-16 place-items-center rounded-full bg-[#e5f7e8] text-[#155d38]">
              <Icon name="farmer" className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900">Farmer Selling Workspace</h1>
            <p className="text-sm text-gray-500 mt-2 mb-6">
              Farmer accounts manage farm profiles and product listings. Shopping carts are available to customer accounts.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <Link href="/products/new" className="btn-primary">Add product</Link>
              <Link href="/farmers/new" className="btn-secondary text-[#155d38]">Farm profile</Link>
            </div>
          </div>
        </div>
      </PageWrapper>
    );
  }

  const amountToFreeDelivery = freeDeliveryThreshold - subtotal;

  const handleCodCheckout = async (orderPayload) => {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload),
    });
    const data = await response.json();
    if (!response.ok) {
      setCheckoutError(data.message || 'Unable to place your order.');
      return;
    }
    setPlacedOrder(data.order);
    clearCart();
  };

  const handleRazorpayCheckout = async (orderPayload, preferredChannel = 'all') => {
    const scriptLoaded = await loadRazorpayCheckoutScript();
    if (!scriptLoaded || !window.Razorpay) {
      setCheckoutError('Unable to load Razorpay Checkout SDK. Check your internet connection and try again.');
      return;
    }

    const createResponse = await fetch('/api/payments/razorpay/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: orderPayload.items }),
    });
    const createData = await createResponse.json();
    if (!createResponse.ok) {
      setCheckoutError(createData.message || 'Unable to initialize Razorpay payment.');
      return;
    }

    const isUpiPreferred = preferredChannel === 'upi';

    await new Promise((resolve) => {
      const options = {
        key: createData.keyId,
        amount: createData.amount,
        currency: createData.currency || 'INR',
        name: 'Farm Fresh Market',
        description: `Fresh local farm order (${cartCount} ${cartCount === 1 ? 'item' : 'items'})`,
        order_id: createData.razorpayOrderId,
        method: {
          upi: true,
          card: true,
          netbanking: true,
          wallet: true,
        },
        ...(isUpiPreferred
          ? {
              config: {
                display: {
                  blocks: {
                    upi_block: {
                      name: 'Pay Instantly with UPI',
                      instruments: [{ method: 'upi', flows: ['qr', 'collect', 'intent'] }],
                    },
                  },
                  sequence: ['block.upi_block'],
                  preferences: { show_default_blocks: true },
                },
              },
            }
          : {}),
        prefill: {
          name: user.fullName || '',
          email: user.email || '',
          contact: orderPayload.contactPhone || user.phone || '',
          ...(isUpiPreferred ? { method: 'upi' } : {}),
        },
        notes: {
          deliveryAddress: orderPayload.deliveryAddress,
          deliverySlot: orderPayload.deliverySlot,
          paymentChannel: preferredChannel,
        },
        theme: {
          color: '#155d38',
        },
        modal: {
          ondismiss: () => {
            setCheckoutError('Payment window was closed before completion. You can retry anytime.');
            resolve();
          },
        },
        handler: async (razorpayResponse) => {
          try {
            const verifyResponse = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: razorpayResponse.razorpay_order_id,
                razorpay_payment_id: razorpayResponse.razorpay_payment_id,
                razorpay_signature: razorpayResponse.razorpay_signature,
                paymentChannel: preferredChannel,
                ...orderPayload,
              }),
            });
            const verifyData = await verifyResponse.json();
            if (!verifyResponse.ok) {
              setCheckoutError(verifyData.message || 'Payment verification failed.');
            } else {
              setPlacedOrder(verifyData.order);
              clearCart();
            }
          } catch (verifyErr) {
            console.error('Razorpay verification request error:', verifyErr);
            setCheckoutError('Network error while verifying your Razorpay payment.');
          } finally {
            resolve();
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (failure) => {
        setCheckoutError(failure?.error?.description || 'Razorpay payment failed. Please try again.');
        resolve();
      });
      rzp.open();
    });
  };

  const handleCheckoutSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setCheckoutError('');

    const orderPayload = {
      items: cartItems.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
      })),
      deliveryAddress: deliveryAddress.trim(),
      contactPhone: contactPhone.trim(),
      deliverySlot,
    };

    try {
      if (paymentMethod === 'razorpay_upi') {
        await handleRazorpayCheckout(orderPayload, 'upi');
      } else if (paymentMethod === 'razorpay') {
        await handleRazorpayCheckout(orderPayload, 'online');
      } else {
        await handleCodCheckout(orderPayload);
      }
    } catch (err) {
      console.error('Checkout error:', err);
      setCheckoutError('Network error while placing your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper>
      {/* Header */}
      <section className="listing-hero py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#79e87e] font-semibold mb-4">
              <Link href="/" className="hover:underline">Home</Link>
              <span>/</span>
              <Link href="/products" className="hover:underline">Products</Link>
              <span>/</span>
              <span className="text-white/50 font-normal">Cart</span>
            </div>
            <h1 className="section-title text-white">Your shopping cart</h1>
            <p className="text-white/60 text-base mt-3">
              {cartCount > 0
                ? `You have ${cartCount} ${cartCount === 1 ? 'item' : 'items'} in your cart.`
                : 'Review your selected fresh products.'}
            </p>
          </div>

          {cartItems.length > 0 && (
            <Link href="/products" className="btn-secondary self-start sm:self-auto">
              ← Continue Shopping
            </Link>
          )}
        </div>
      </section>

      {/* Main Cart Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {cartItems.length === 0 ? (
          <div className="soft-panel max-w-lg mx-auto text-center py-16 px-6">
            <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center text-[#155d38] mx-auto mb-6">
              <Icon name="cart" className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Your Cart is Empty</h2>
            <p className="text-gray-500 text-sm leading-relaxed mb-8 max-w-sm mx-auto">
              Looks like you haven&apos;t added any farm fresh products yet. Connect directly with local farmers today!
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/products" className="btn-primary">Browse Fresh Products</Link>
              <Link href="/farmers" className="btn-secondary text-[#155d38]">Meet Our Farmers</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Products List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 text-xs sm:text-sm text-emerald-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Icon name="truck" className="w-5 h-5 shrink-0" />
                  {amountToFreeDelivery > 0 ? (
                    <span>
                      Add <strong>₹{amountToFreeDelivery.toFixed(2)}</strong> more to unlock{' '}
                      <strong>FREE Delivery</strong>!
                    </span>
                  ) : (
                    <span className="font-semibold text-emerald-900">You qualify for free delivery.</span>
                  )}
                </div>
                <div className="w-24 bg-emerald-200 rounded-full h-2 overflow-hidden hidden sm:block">
                  <div
                    className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${freeDeliveryThreshold > 0 ? Math.min(100, (subtotal / freeDeliveryThreshold) * 100) : 100}%`,
                    }}
                  />
                </div>
              </div>

              <div className="soft-panel overflow-hidden">
                <div className="p-4 sm:p-6 border-b border-gray-100 flex items-center justify-between">
                  <h2 className="font-bold text-gray-900 text-base">Order Items ({cartItems.length})</h2>
                  <button
                    onClick={() => {
                      if (confirm('Are you sure you want to clear your cart?')) {
                        clearCart();
                      }
                    }}
                    className="text-xs font-medium text-red-500 hover:text-red-700 hover:underline transition"
                  >
                    Clear All
                  </button>
                </div>

                <div className="divide-y divide-gray-100">
                  {cartItems.map((item) => {
                    const itemTotal = item.price * item.quantity;
                    const atMaxStock = Number.isFinite(item.stock) && item.quantity >= item.stock;
                    return (
                      <div
                        key={item.id}
                        className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition"
                      >
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-100 flex items-center justify-center">
                            {item.image ? (
                              <Image
                                src={item.image}
                                alt={item.name}
                                fill
                                unoptimized
                                sizes="64px"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center text-[#155d38]">
                                <Icon name="leaf" className="w-8 h-8" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-gray-900 text-sm sm:text-base truncate">{item.name}</h3>
                            <p className="text-xs text-gray-500 flex items-center gap-2 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                <Icon name="farmer" className="w-3.5 h-3.5" />
                                {item.farmerName}
                              </span>
                              {item.isOrganic && (
                                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-medium">
                                  Organic
                                </span>
                              )}
                            </p>
                            <p className="text-xs font-semibold text-green-700 mt-1">
                              ₹{item.price.toFixed(2)}{' '}
                              <span className="text-gray-400 font-normal">/ {item.unit}</span>
                              {Number.isFinite(item.stock) && (
                                <span className="text-[11px] text-gray-400 ml-2">({item.stock} in stock)</span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-0 border-gray-100">
                          <div className="flex items-center border border-gray-200 rounded-lg bg-gray-50 p-0.5">
                            <button
                              onClick={() => decreaseQuantity(item.id)}
                              className="w-8 h-8 rounded-md bg-white text-gray-600 font-bold hover:bg-gray-100 transition flex items-center justify-center shadow-xs"
                              aria-label="Decrease quantity"
                            >
                              -
                            </button>
                            <QuantityInput
                              quantity={item.quantity}
                              maxStock={item.stock}
                              itemName={item.name}
                              onCommit={(val) => updateQuantity(item.id, val)}
                            />
                            <button
                              onClick={() => increaseQuantity(item.id)}
                              disabled={atMaxStock}
                              className="w-8 h-8 rounded-md bg-white text-gray-600 font-bold hover:bg-gray-100 disabled:opacity-40 transition flex items-center justify-center shadow-xs"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          <div className="text-right min-w-[70px]">
                            <p className="font-extrabold text-gray-900 text-sm sm:text-base">₹{itemTotal.toFixed(2)}</p>
                            <p className="text-[11px] text-gray-400">Total</p>
                          </div>

                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition"
                            title="Remove from cart"
                            aria-label={`Remove ${item.name} from cart`}
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Order Summary */}
            <div className="soft-panel p-6 sticky top-28">
              <h2 className="font-extrabold text-gray-900 text-lg mb-4 pb-3 border-b border-gray-100">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm text-gray-600 mb-6">
                <div className="flex justify-between">
                  <span>Items Subtotal</span>
                  <span className="font-semibold text-gray-900">₹{subtotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span>Delivery Fee</span>
                  <span>
                    {deliveryFee === 0 ? (
                      <span className="text-emerald-600 font-semibold uppercase text-xs">FREE</span>
                    ) : (
                      <span className="font-semibold text-gray-900">₹{deliveryFee.toFixed(2)}</span>
                    )}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Farm Handling & Packaging</span>
                  <span className="text-emerald-600 font-semibold text-xs uppercase">FREE</span>
                </div>

                <div className="pt-4 border-t border-gray-100 flex justify-between items-baseline">
                  <span className="text-base font-bold text-gray-900">Total Amount</span>
                  <div className="text-right">
                    <span className="text-2xl font-extrabold text-green-700">₹{total.toFixed(2)}</span>
                    <p className="text-[11px] text-gray-400 mt-0.5">Includes all taxes</p>
                  </div>
                </div>
              </div>

              <button
                onClick={openCheckoutModal}
                disabled={maintenanceMode}
                className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Icon name="lock" className="w-4 h-4" />{' '}
                {maintenanceMode ? 'Checkout paused (Maintenance)' : 'Proceed to checkout'}
              </button>

              <div className="mt-6 pt-6 border-t border-gray-100 space-y-2.5 text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <Icon name="check" className="w-4 h-4 text-green-600" />
                  <span>100% Direct from verified local farmers</span>
                </div>
                <div className="flex items-center gap-2">
                  <Icon name="check" className="w-4 h-4 text-green-600" />
                  <span>Razorpay UPI, Cards, NetBanking & COD supported</span>
                </div>
                <div className="flex items-center gap-2">
                  <Icon name="check" className="w-4 h-4 text-green-600" />
                  <span>Live MongoDB order tracking & instant stock updates</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Checkout Modal */}
      {checkoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="auth-card max-w-md w-full p-6 sm:p-8 relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => {
                setCheckoutModalOpen(false);
                setPlacedOrder(null);
              }}
              className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 text-lg"
              aria-label="Close"
            >
              <Icon name="close" className="w-5 h-5" />
            </button>

            {placedOrder ? (
              <div className="text-center py-4">
                <div className="mx-auto mb-4 grid w-16 h-16 place-items-center rounded-full bg-[#e5f7e8] text-[#155d38]">
                  <Icon name="sparkles" className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-extrabold text-gray-900 mb-2">Order Confirmed!</h3>
                <p className="text-gray-600 text-sm mb-4">
                  Thank you for supporting local farmers! Your order has been saved and product stock has been updated.
                </p>
                <div className="bg-green-50 p-4 rounded-xl text-xs text-green-800 mb-6 text-left space-y-1.5">
                  <p><strong>Order ID:</strong> #{placedOrder.id}</p>
                  {placedOrder.razorpayPaymentId && (
                    <p><strong>Razorpay Payment ID:</strong> <span className="font-mono">{placedOrder.razorpayPaymentId}</span></p>
                  )}
                  <p><strong>Delivery Address:</strong> {placedOrder.deliveryAddress}</p>
                  <p><strong>Delivery Slot:</strong> {placedOrder.deliverySlot}</p>
                  <p><strong>Total Amount:</strong> ₹{Number(placedOrder.total).toFixed(2)}</p>
                  <p><strong>Payment Method:</strong> {placedOrder.paymentMethod || 'Cash on Delivery (COD)'}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/"
                    onClick={() => {
                      setCheckoutModalOpen(false);
                      setPlacedOrder(null);
                    }}
                    className="py-3 rounded-xl border border-green-200 text-green-800 font-bold text-xs hover:bg-green-50 transition"
                  >
                    Track My Orders
                  </Link>
                  <button
                    onClick={() => {
                      setCheckoutModalOpen(false);
                      setPlacedOrder(null);
                    }}
                    className="bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 text-xs transition"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Icon name="package" className="w-6 h-6 text-[#155d38]" />
                  <h3 className="text-xl font-bold text-gray-900">Complete Your Order</h3>
                </div>
                <p className="text-xs text-gray-500 mb-5">
                  Confirm your delivery details and choose your payment method.
                </p>

                {checkoutError && (
                  <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                    {checkoutError}
                  </div>
                )}

                <form onSubmit={handleCheckoutSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Address *</label>
                    <input
                      type="text"
                      required
                      minLength={5}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House no, Street, Locality, City"
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Phone *</label>
                      <input
                        type="tel"
                        required
                        minLength={8}
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Slot</label>
                      <select
                        value={deliverySlot}
                        onChange={(e) => setDeliverySlot(e.target.value)}
                        className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500 focus:outline-none bg-white"
                      >
                        <option>Tomorrow Morning (7AM - 10AM)</option>
                        <option>Tomorrow Evening (4PM - 7PM)</option>
                      </select>
                    </div>
                  </div>

                  {/* Payment Method Selection */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-gray-700">Payment Method</label>
                    <div className="grid grid-cols-1 gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('razorpay_upi')}
                        className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
                          paymentMethod === 'razorpay_upi'
                            ? 'border-[#155d38] bg-[#e5f7e8]/70 ring-2 ring-[#155d38]/20'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-gray-900">UPI (GPay / PhonePe / Paytm)</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                              Razorpay UPI
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            Instant UPI QR or UPI ID · Test UPI: <span className="font-mono text-gray-700">success@razorpay</span>
                          </p>
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            paymentMethod === 'razorpay_upi' ? 'border-[#155d38]' : 'border-gray-300'
                          }`}
                        >
                          {paymentMethod === 'razorpay_upi' && <span className="w-2 h-2 rounded-full bg-[#155d38]" />}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('razorpay')}
                        className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
                          paymentMethod === 'razorpay'
                            ? 'border-[#155d38] bg-[#e5f7e8]/70 ring-2 ring-[#155d38]/20'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-gray-900">Cards / NetBanking / Wallets</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                              Razorpay
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5">Credit/Debit Cards, NetBanking &amp; Wallets</p>
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            paymentMethod === 'razorpay' ? 'border-[#155d38]' : 'border-gray-300'
                          }`}
                        >
                          {paymentMethod === 'razorpay' && <span className="w-2 h-2 rounded-full bg-[#155d38]" />}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cod')}
                        className={`p-3.5 rounded-xl border text-left transition flex items-center justify-between ${
                          paymentMethod === 'cod'
                            ? 'border-[#155d38] bg-[#e5f7e8]/70 ring-2 ring-[#155d38]/20'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                        }`}
                      >
                        <div>
                          <span className="text-xs font-extrabold text-gray-900">Cash on Delivery (COD)</span>
                          <p className="text-[11px] text-gray-500 mt-0.5">Pay cash or UPI when your harvest arrives</p>
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            paymentMethod === 'cod' ? 'border-[#155d38]' : 'border-gray-300'
                          }`}
                        >
                          {paymentMethod === 'cod' && <span className="w-2 h-2 rounded-full bg-[#155d38]" />}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3.5 rounded-xl text-xs space-y-1.5">
                    <div className="flex justify-between font-semibold text-gray-800">
                      <span>Total to Pay:</span>
                      <span className="text-green-700 font-bold">₹{total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-gray-500">
                      <span>Selected Method:</span>
                      <span>
                        {paymentMethod === 'razorpay_upi'
                          ? 'Razorpay UPI'
                          : paymentMethod === 'razorpay'
                          ? 'Razorpay Online (Cards / NetBanking)'
                          : 'Cash on Delivery (COD)'}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-green-600 text-white font-bold py-3.5 rounded-xl hover:bg-green-700 disabled:opacity-60 transition text-sm shadow-md mt-2"
                  >
                    {submitting
                      ? paymentMethod !== 'cod'
                        ? 'Opening Razorpay…'
                        : 'Placing Order…'
                      : paymentMethod === 'razorpay_upi'
                      ? `Pay ₹${total.toFixed(2)} via Razorpay UPI`
                      : paymentMethod === 'razorpay'
                      ? `Pay ₹${total.toFixed(2)} with Razorpay`
                      : `Confirm COD Order (₹${total.toFixed(2)})`}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </PageWrapper>
  );
}

function QuantityInput({ quantity, maxStock, itemName, onCommit }) {
  const [draft, setDraft] = useState(null);
  const limit = Number.isFinite(maxStock) ? maxStock : 9999;

  const commit = (raw) => {
    const parsed = parseInt(raw, 10);
    if (Number.isInteger(parsed) && parsed >= 1) {
      onCommit(Math.min(limit, parsed));
    }
    setDraft(null);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      aria-label={`Quantity for ${itemName}`}
      value={draft !== null ? draft : String(quantity)}
      onFocus={(e) => {
        setDraft(String(quantity));
        e.target.select();
      }}
      onChange={(e) => {
        const digitsOnly = e.target.value.replace(/\D/g, '');
        setDraft(digitsOnly);
        const parsed = parseInt(digitsOnly, 10);
        if (Number.isInteger(parsed) && parsed >= 1) {
          onCommit(Math.min(limit, parsed));
        }
      }}
      onBlur={() => commit(draft ?? String(quantity))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit(draft ?? String(quantity));
          e.currentTarget.blur();
        }
      }}
      className="w-14 h-8 text-center font-bold text-sm text-gray-800 bg-transparent focus:bg-white rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
    />
  );
}
