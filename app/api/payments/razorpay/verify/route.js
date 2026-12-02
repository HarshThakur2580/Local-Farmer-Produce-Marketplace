import crypto from 'crypto';
import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import { getCurrentUser } from '@/lib/server/authSession';
import { getPlatformSettings } from '@/lib/server/settings';

function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  if (!orderId || !paymentId || !signature || !secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuffer = Buffer.from(expected, 'utf8');
  const receivedBuffer = Buffer.from(String(signature), 'utf8');
  if (expectedBuffer.length !== receivedBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

export async function POST(request) {
  try {
    const keySecret = (process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || '').trim();
    if (!keySecret) {
      return NextResponse.json({ message: 'Razorpay secret is not configured on the server.' }, { status: 500 });
    }

    await dbConnect();
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Sign in required to verify payment.' }, { status: 401 });
    }

    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      paymentChannel,
      items,
      deliveryAddress,
      contactPhone,
      deliverySlot,
    } = body || {};

    const isSignatureValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      keySecret
    );

    if (!isSignatureValid) {
      return NextResponse.json(
        { message: 'Payment signature verification failed. Please contact support if amount was debited.' },
        { status: 400 }
      );
    }

    // Prevent duplicate order creation on retry
    const existingOrder = await Order.findOne({ razorpayPaymentId: razorpay_payment_id });
    if (existingOrder) {
      return NextResponse.json({ order: existingOrder.toJSON() }, { status: 200 });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Order must contain at least one item.' }, { status: 400 });
    }

    const settings = await getPlatformSettings();

    // Validate products first
    const productDocs = [];
    for (const it of items) {
      const productId = it.productId || it.id;
      const quantity = Number(it.quantity);
      if (!mongoose.Types.ObjectId.isValid(productId) || !Number.isInteger(quantity) || quantity < 1) {
        return NextResponse.json({ message: 'Invalid item in order.' }, { status: 400 });
      }
      const product = await Product.findById(productId);
      if (!product) {
        return NextResponse.json({ message: 'Product not found.' }, { status: 404 });
      }
      productDocs.push({ product, quantity });
    }

    // Atomically decrement stock
    const orderItems = [];
    let subtotal = 0;
    for (const { product, quantity } of productDocs) {
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      if (!updated) {
        for (const prev of orderItems) {
          await Product.findByIdAndUpdate(prev.productId, { $inc: { stock: prev.quantity } });
        }
        return NextResponse.json(
          { message: `Stock ran out for "${product.name}" during payment. Please contact support for a refund.` },
          { status: 409 }
        );
      }
      subtotal += product.price * quantity;
      orderItems.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity,
        unit: product.unit,
        farmerId: product.farmerId || null,
        farmerName: product.farmerName || '',
        image: product.image || '',
      });
    }

    const freeThreshold = Number(settings.freeDeliveryThreshold ?? 199);
    const defaultFee = Number(settings.defaultDeliveryFee ?? 30);
    const deliveryFee = subtotal >= freeThreshold ? 0 : defaultFee;
    const total = Math.round((subtotal + deliveryFee) * 100) / 100;

    const order = await Order.create({
      createdBy: user._id,
      customerId: user._id,
      customerName: user.fullName,
      customerEmail: user.email,
      deliveryAddress:
        typeof deliveryAddress === 'string' && deliveryAddress.trim()
          ? deliveryAddress.trim()
          : user.location || 'Not provided',
      contactPhone:
        typeof contactPhone === 'string' && contactPhone.trim()
          ? contactPhone.trim()
          : user.phone || '',
      deliverySlot:
        typeof deliverySlot === 'string' && deliverySlot.trim()
          ? deliverySlot.trim()
          : 'Tomorrow Morning (7AM - 10AM)',
      items: orderItems,
      subtotal: Math.round(subtotal * 100) / 100,
      deliveryFee,
      total,
      status: 'confirmed',
      paymentMethod: paymentChannel === 'upi' ? 'Razorpay (UPI)' : 'Razorpay (Online)',
      paymentStatus: 'Completed',
      payoutStatus: 'Scheduled',
      commissionRate: Number(settings.platformCommissionRate ?? 10),
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      statusHistory: [
        { status: 'pending', note: 'Order placed online', timestamp: new Date() },
        {
          status: 'confirmed',
          note:
            paymentChannel === 'upi'
              ? `UPI payment verified via Razorpay (${razorpay_payment_id})`
              : `Online payment verified via Razorpay (${razorpay_payment_id})`,
          timestamp: new Date(),
        },
      ],
    });

    return NextResponse.json({ order: order.toJSON() }, { status: 201 });
  } catch (error) {
    console.error('Razorpay verify error:', error);
    return NextResponse.json({ message: 'Unable to finalize Razorpay payment.' }, { status: 500 });
  }
}
