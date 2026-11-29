import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Order from '@/models/Order';
import Product from '@/models/Product';
import { getCurrentUser } from '@/lib/server/authSession';

export async function GET() {
  try {
    await dbConnect();
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    return NextResponse.json({ orders });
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

    const body = await request.json();
    const { items, total } = body;
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ message: 'Order must contain items.' }, { status: 400 });
    }

    // Validate stock availability first (read-only pass)
    const productDocs = [];
    for (const it of items) {
      if (!mongoose.Types.ObjectId.isValid(it.productId)) {
        return NextResponse.json({ message: `Invalid product ID: ${it.productId}` }, { status: 400 });
      }
      const product = await Product.findById(it.productId);
      if (!product) {
        return NextResponse.json({ message: `Product not found.` }, { status: 404 });
      }
      if (product.stock < it.quantity) {
        return NextResponse.json(
          { message: `Only ${product.stock} units of "${product.name}" are available.` },
          { status: 400 }
        );
      }
      productDocs.push({ product, quantity: it.quantity });
    }

    // Deduct stock sequentially (works without replica set)
    const orderItems = [];
    for (const { product, quantity } of productDocs) {
      await Product.findByIdAndUpdate(
        product._id,
        { $inc: { stock: -quantity } },
        { new: true }
      );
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

    // Create the order document
    const order = await Order.create({
      createdBy: user._id,
      customerId: user._id,
      items: orderItems,
      total: Number(total) || 0,
      status: 'pending',
    });

    return NextResponse.json({ order: { id: order._id.toString(), total: order.total } }, { status: 201 });
  } catch (error) {
    console.error('Order endpoint error:', error);
    return NextResponse.json({ message: 'Unable to process order.' }, { status: 500 });
  }
}
