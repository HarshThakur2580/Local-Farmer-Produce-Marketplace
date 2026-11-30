import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Product from '@/models/Product';
import { getCurrentUser } from '@/lib/server/authSession';
import { getPlatformSettings } from '@/lib/server/settings';

function getRazorpayCredentials() {
  const keyId = (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || '').trim();
  return { keyId, keySecret };
}

export async function POST(request) {
  try {
    const { keyId, keySecret } = getRazorpayCredentials();
    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          message:
            'Razorpay credentials are not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to your .env file and restart the server.',
        },
        { status: 500 }
      );
    }

    await dbConnect();
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Please sign in to pay with Razorpay.' }, { status: 401 });
    }
    if (user.status === 'Suspended') {
      return NextResponse.json({ message: 'Suspended accounts cannot place orders.' }, { status: 403 });
    }
    if (user.accountType !== 'customer') {
      return NextResponse.json({ message: 'Only customer accounts can place orders.' }, { status: 403 });
    }

    const settings = await getPlatformSettings();
    if (settings.maintenanceMode) {
      return NextResponse.json(
        { message: 'Checkout is temporarily paused for platform maintenance.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { items } = body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Your cart is empty.' }, { status: 400 });
    }

    // Validate all items and compute authoritative total on the server
    let subtotal = 0;
    for (const it of items) {
      const productId = it.productId || it.id;
      const quantity = Number(it.quantity);
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json({ message: 'Invalid product in cart.' }, { status: 400 });
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return NextResponse.json({ message: 'Invalid item quantity.' }, { status: 400 });
      }
      const product = await Product.findById(productId);
      if (!product || product.status !== 'active') {
        return NextResponse.json({ message: 'One of the products in your cart is no longer available.' }, { status: 404 });
      }
      if (product.stock < quantity) {
        return NextResponse.json(
          { message: `Only ${product.stock} units of "${product.name}" are available.` },
          { status: 400 }
        );
      }
      subtotal += product.price * quantity;
    }

    const freeThreshold = Number(settings.freeDeliveryThreshold ?? 199);
    const defaultFee = Number(settings.defaultDeliveryFee ?? 30);
    const deliveryFee = subtotal >= freeThreshold ? 0 : defaultFee;
    const total = Math.round((subtotal + deliveryFee) * 100) / 100;
    const amountInPaise = Math.round(total * 100);

    if (amountInPaise < 100) {
      return NextResponse.json({ message: 'Minimum online payment amount is ₹1.00.' }, { status: 400 });
    }

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const razorpayResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: 'INR',
        receipt: `ffm_${Date.now().toString().slice(-8)}`,
        notes: {
          customerId: user._id.toString(),
          customerEmail: user.email,
        },
      }),
    });

    const razorpayData = await razorpayResponse.json();
    if (!razorpayResponse.ok) {
      console.error('Razorpay order creation failed:', razorpayData);
      return NextResponse.json(
        { message: razorpayData?.error?.description || 'Unable to initialize Razorpay payment.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      razorpayOrderId: razorpayData.id,
      amount: razorpayData.amount,
      currency: razorpayData.currency || 'INR',
      keyId,
      subtotal: Math.round(subtotal * 100) / 100,
      deliveryFee,
      total,
    });
  } catch (error) {
    console.error('Razorpay create-order error:', error);
    return NextResponse.json({ message: 'Unable to start Razorpay checkout.' }, { status: 500 });
  }
}
