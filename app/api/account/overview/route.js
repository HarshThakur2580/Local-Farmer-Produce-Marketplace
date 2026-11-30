import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import Farmer from '@/models/Farmer';
import Product from '@/models/Product';
import Order from '@/models/Order';
import Inquiry from '@/models/Inquiry';
import { getCurrentUser } from '@/lib/server/authSession';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ message: 'Sign in required.' }, { status: 401 });

    await dbConnect();
    if (user.accountType !== 'farmer') {
      const [orders, inquiries] = await Promise.all([
        Order.find({ customerId: user._id }).sort({ createdAt: -1 }).limit(10),
        Inquiry.find({ senderId: user._id }).sort({ createdAt: -1 }).limit(10),
      ]);
      return NextResponse.json({
        accountType: user.accountType,
        orders: orders.map((o) => o.toJSON()),
        inquiries: inquiries.map((i) => i.toJSON()),
      });
    }

    const [farmer, products] = await Promise.all([
      Farmer.findOne({ owner: user._id }),
      Product.find({ createdBy: user._id }).sort({ createdAt: -1 }),
    ]);

    let inquiries = [];
    let orders = [];
    if (farmer) {
      [inquiries, orders] = await Promise.all([
        Inquiry.find({ farmerId: farmer._id }).sort({ createdAt: -1 }).limit(20),
        Order.find({ 'items.farmerId': farmer._id }).sort({ createdAt: -1 }).limit(10),
      ]);
    }

    return NextResponse.json({
      accountType: 'farmer',
      farmer: farmer ? farmer.toJSON() : null,
      products: products.slice(0, 8).map((product) => product.toJSON()),
      inquiries: inquiries.map((i) => i.toJSON()),
      orders: orders.map((o) => o.toJSON()),
      stats: {
        products: products.length,
        activeProducts: products.filter((product) => product.status === 'active').length,
        totalStock: products.reduce((sum, product) => sum + product.stock, 0),
        unreadInquiries: inquiries.filter((i) => i.status === 'Unread').length,
      },
    });
  } catch (error) {
    console.error('Account overview error:', error);
    return NextResponse.json({ message: 'Unable to load account overview.' }, { status: 500 });
  }
}
