import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Farmer from '@/models/Farmer';
import { getCurrentUser } from '@/lib/server/authSession';
import { getPlatformSettings } from '@/lib/server/settings';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Sign in to view your orders.' }, { status: 401 });
    }

    await dbConnect();
    if (user.accountType === 'farmer') {
      const farmer = await Farmer.findOne({ owner: user._id });
      if (!farmer) return NextResponse.json({ orders: [] });
      const orders = await Order.find({ 'items.farmerId': farmer._id }).sort({ createdAt: -1 }).limit(50);
      return NextResponse.json({ orders: orders.map((o) => o.toJSON()) });
    }

    const orders = await Order.find({ customerId: user._id }).sort({ createdAt: -1 }).limit(50);
    return NextResponse.json({ orders: orders.map((o) => o.toJSON()) });
  } catch (error) {
    console.error('Orders fetch error:', error);
    return NextResponse.json({ message: 'Unable to load orders.' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    await dbConnect();
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Sign in to place an order.' }, { status: 401 });
    }
    if (user.status === 'Suspended') {
      return NextResponse.json(
        { message: 'Your account is currently suspended and cannot place new orders.' },
        { status: 403 }
      );
    }
    if (user.accountType !== 'customer') {
      return NextResponse.json({ message: 'Only customer accounts can place orders.' }, { status: 403 });
    }

    const settings = await getPlatformSettings();
    if (settings.maintenanceMode) {
      return NextResponse.json(
        { message: 'Checkout is temporarily paused for platform maintenance. Please try again shortly.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { items } = body;
    const deliveryAddress =
      typeof body.deliveryAddress === 'string' && body.deliveryAddress.trim()
        ? body.deliveryAddress.trim()
        : user.location || 'Not provided';
    const contactPhone =
      typeof body.contactPhone === 'string' && body.contactPhone.trim()
        ? body.contactPhone.trim()
        : user.phone || '';
    const deliverySlot =
      typeof body.deliverySlot === 'string' && body.deliverySlot.trim()
        ? body.deliverySlot.trim()
        : 'Tomorrow Morning (7AM - 10AM)';

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Order must contain at least one item.' }, { status: 400 });
    }

    // Validate stock availability first (read-only pass)
    const productDocs = [];
    for (const it of items) {
      const productId = it.productId || it.id;
      const quantity = Number(it.quantity);
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return NextResponse.json({ message: `Invalid product ID: ${productId}` }, { status: 400 });
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return NextResponse.json({ message: 'Item quantity must be a whole number of at least 1.' }, { status: 400 });
      }
      const product = await Product.findById(productId);
      if (!product || product.status !== 'active') {
        return NextResponse.json({ message: `Product is no longer available.` }, { status: 404 });
      }
      if (product.stock < quantity) {
        return NextResponse.json(
          { message: `Only ${product.stock} units of "${product.name}" are available.` },
          { status: 400 }
        );
      }
      productDocs.push({ product, quantity });
    }

    // Deduct stock atomically per product (works on standalone and Atlas MongoDB)
    const orderItems = [];
    let subtotal = 0;
    for (const { product, quantity } of productDocs) {
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      if (!updated) {
        // Rollback already-deducted items
        for (const prev of orderItems) {
          await Product.findByIdAndUpdate(prev.productId, { $inc: { stock: prev.quantity } });
        }
        return NextResponse.json(
          { message: `Insufficient stock for "${product.name}". Please refresh your cart.` },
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
      deliveryAddress,
      contactPhone,
      deliverySlot,
      items: orderItems,
      subtotal: Math.round(subtotal * 100) / 100,
      deliveryFee,
      total,
      status: 'pending',
      paymentMethod: 'Cash on Delivery (COD)',
      paymentStatus: 'Completed',
      payoutStatus: 'Scheduled',
      commissionRate: Number(settings.platformCommissionRate ?? 10),
      statusHistory: [
        { status: 'pending', note: 'Order placed (Cash on Delivery)', timestamp: new Date() },
      ],
    });

    return NextResponse.json({ order: order.toJSON() }, { status: 201 });
  } catch (error) {
    console.error('Order endpoint error:', error);
    return NextResponse.json({ message: 'Unable to process order.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: 'Sign in required.' }, { status: 401 });
    }

    const body = await request.json();
    const orderId = typeof body.orderId === 'string' ? body.orderId.trim() : '';
    const complaintNotes = typeof body.complaintNotes === 'string' ? body.complaintNotes.trim() : '';

    if (!mongoose.isValidObjectId(orderId)) {
      return NextResponse.json({ message: 'Invalid order ID.' }, { status: 400 });
    }
    if (complaintNotes.length < 5 || complaintNotes.length > 1000) {
      return NextResponse.json({ message: 'Please describe your issue in at least 5 characters.' }, { status: 400 });
    }

    await dbConnect();
    const order = await Order.findOneAndUpdate(
      { _id: orderId, customerId: user._id },
      { $set: { complaintStatus: 'Open', complaintNotes } },
      { new: true }
    );
    if (!order) {
      return NextResponse.json({ message: 'Order not found.' }, { status: 404 });
    }

    return NextResponse.json({ order: order.toJSON() });
  } catch (error) {
    console.error('Order complaint error:', error);
    return NextResponse.json({ message: 'Unable to report order issue.' }, { status: 500 });
  }
}
