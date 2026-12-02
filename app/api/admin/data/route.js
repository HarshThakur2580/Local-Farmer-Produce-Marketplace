import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import Farmer from '@/models/Farmer';
import Product from '@/models/Product';
import Category from '@/models/Category';
import AuditLog from '@/models/AuditLog';
import Order from '@/models/Order';
import Review from '@/models/Review';
import Notification from '@/models/Notification';
import { verifyServerAdminAuth } from '@/lib/server/adminService';
import { getPlatformSettings } from '@/lib/server/settings';

export const dynamic = 'force-dynamic';

function dateLabel(value) {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function mapProductStatus(status) {
  if (status === 'pending') return 'Pending';
  if (status === 'rejected') return 'Rejected';
  if (status === 'inactive') return 'Suspended';
  return 'Approved';
}

function resolveFarmerStatus(farmer) {
  if (farmer.status && ['Pending', 'Approved', 'Rejected', 'Suspended'].includes(farmer.status)) {
    return farmer.status;
  }
  return farmer.isVerified ? 'Approved' : 'Pending';
}

export async function GET() {
  const auth = await verifyServerAdminAuth();
  if (!auth.authorized) return NextResponse.json({ message: auth.error }, { status: 401 });

  try {
    await dbConnect();
    const [users, farmerDocs, productDocs, categoryDocs, auditDocs, orderDocs, reviewDocs, notificationDocs, settings] =
      await Promise.all([
        User.find().sort({ createdAt: -1 }).lean(),
        Farmer.find().sort({ createdAt: -1 }).lean(),
        Product.find().sort({ createdAt: -1 }).lean(),
        Category.find().sort({ createdAt: -1 }).lean(),
        AuditLog.find().sort({ createdAt: -1 }).limit(200),
        Order.find().sort({ createdAt: -1 }).lean(),
        Review.find().sort({ createdAt: -1 }).limit(200).lean(),
        Notification.find().sort({ createdAt: -1 }).limit(100).lean(),
        getPlatformSettings(),
      ]);

    const userMap = new Map();
    for (const u of users) {
      userMap.set(u._id.toString(), u);
    }

    const productsByFarmer = new Map();
    for (const product of productDocs) {
      if (!product.farmerId) continue;
      const key = product.farmerId.toString();
      productsByFarmer.set(key, (productsByFarmer.get(key) || 0) + 1);
    }

    // Aggregate order metrics per customer and per farmer
    const customerStats = new Map();
    const farmerRevenue = new Map();

    for (const o of orderDocs) {
      const cid = o.customerId?.toString();
      if (cid) {
        const cur = customerStats.get(cid) || { count: 0, spent: 0 };
        cur.count += 1;
        if (o.status !== 'cancelled' && o.paymentStatus !== 'Refunded') {
          cur.spent += Number(o.total || 0);
        }
        customerStats.set(cid, cur);
      }

      if (o.status !== 'cancelled' && o.paymentStatus !== 'Refunded') {
        const rate = Number(o.commissionRate ?? settings.platformCommissionRate ?? 10) / 100;
        for (const item of o.items || []) {
          const fid = item.farmerId?.toString();
          if (fid) {
            const lineNet = Number(item.price || 0) * Number(item.quantity || 0) * (1 - rate);
            farmerRevenue.set(fid, (farmerRevenue.get(fid) || 0) + lineNet);
          }
        }
      }
    }

    const customers = users
      .filter((user) => user.accountType === 'customer')
      .map((user) => {
        const id = user._id.toString();
        const stats = customerStats.get(id) || { count: 0, spent: 0 };
        return {
          id,
          name: user.fullName,
          email: user.email,
          phone: user.phone,
          address: user.location || 'Not provided',
          joinedDate: dateLabel(user.createdAt),
          ordersCount: stats.count,
          totalSpent: Math.round(stats.spent * 100) / 100,
          status: user.status || 'Active',
          suspensionReason: user.suspensionReason || '',
        };
      });

    const farmers = farmerDocs.map((farmer) => {
      const id = farmer._id.toString();
      const status = resolveFarmerStatus(farmer);
      return {
        id,
        name: farmer.name,
        farmName: farmer.farmName,
        email: farmer.email,
        phone: farmer.phone,
        location: farmer.location,
        bio: farmer.bio,
        specialties: farmer.specialties || [],
        yearsActive: farmer.yearsActive || 0,
        rating: farmer.rating || 0,
        totalProducts: productsByFarmer.get(id) || 0,
        totalRevenue: Math.round((farmerRevenue.get(id) || 0) * 100) / 100,
        verified: Boolean(farmer.isVerified),
        isVerified: Boolean(farmer.isVerified),
        verificationDocs: farmer.isVerified ? 'Verified in database' : 'Awaiting administrator verification',
        status,
        badge: farmer.badge || (farmer.isVerified ? 'Verified Farmer' : 'Community Farmer'),
        rejectionReason: farmer.rejectionReason || '',
        suspensionReason: farmer.suspensionReason || '',
        joinedDate: dateLabel(farmer.createdAt),
        createdAt: farmer.createdAt,
      };
    });

    const products = productDocs.map((product) => ({
      id: product._id.toString(),
      name: product.name,
      farmerId: product.farmerId?.toString() || null,
      farmerName: product.farmerName,
      location: product.location,
      description: product.description,
      category: product.category,
      price: product.price,
      unit: product.unit,
      stock: product.stock,
      isOrganic: product.isOrganic,
      image: product.image || '',
      rating: product.rating || 0,
      reviewsCount: product.reviews || 0,
      status: mapProductStatus(product.status),
      rejectionReason: product.rejectionReason || '',
      createdAt: dateLabel(product.createdAt),
    }));

    // Build categories from persisted Category docs + any product category not yet persisted
    const productCountsByCategory = new Map();
    for (const product of productDocs) {
      const key = (product.category || '').trim().toLowerCase();
      if (!key) continue;
      productCountsByCategory.set(key, (productCountsByCategory.get(key) || 0) + 1);
    }

    const categoriesByNameLower = new Map();
    for (const cat of categoryDocs) {
      const key = cat.name.trim().toLowerCase();
      categoriesByNameLower.set(key, {
        id: cat._id.toString(),
        name: cat.name,
        slug: cat.slug,
        description: cat.description || 'Agricultural product category.',
        productsCount: productCountsByCategory.get(key) || 0,
        status: cat.status || 'Active',
        createdAt: dateLabel(cat.createdAt),
        persisted: true,
      });
    }

    for (const product of productDocs) {
      const rawName = (product.category || '').trim();
      const key = rawName.toLowerCase();
      if (!key || categoriesByNameLower.has(key)) continue;
      const slug = key.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'general';
      categoriesByNameLower.set(key, {
        id: `derived-${slug}`,
        name: rawName,
        slug,
        description: 'Derived from live MongoDB product listings.',
        productsCount: productCountsByCategory.get(key) || 0,
        status: 'Active',
        createdAt: dateLabel(product.createdAt),
        persisted: false,
      });
    }

    const categories = Array.from(categoriesByNameLower.values());

    // Transform orders & build financial payment ledger entries
    const orders = [];
    const payments = [];

    for (const o of orderDocs) {
      const id = o._id.toString();
      const customer = userMap.get(o.customerId?.toString()) || null;
      const customerName = o.customerName || customer?.fullName || 'Unknown Customer';
      const customerEmail = o.customerEmail || customer?.email || '';
      const items = o.items || [];
      const uniqueFarmers = Array.from(new Set(items.map((it) => it.farmerName).filter(Boolean)));
      const farmerName = uniqueFarmers.length ? uniqueFarmers.join(', ') : 'Marketplace Farmer';
      const itemsSummary = items.map((it) => `${it.name} ×${it.quantity}`).join(', ');
      const itemsCount = items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
      const status = o.status ? o.status.charAt(0).toUpperCase() + o.status.slice(1) : 'Pending';
      const paymentStatus = o.paymentStatus || (status === 'Cancelled' ? 'Refunded' : 'Completed');
      const payoutStatus = o.payoutStatus || (paymentStatus === 'Refunded' ? 'Cancelled' : 'Scheduled');
      const grossAmount = Number(o.total || 0);
      const rate = Number(o.commissionRate ?? settings.platformCommissionRate ?? 10) / 100;
      const platformFee = Math.round(grossAmount * rate * 100) / 100;
      const netPayout = Math.round((grossAmount - platformFee) * 100) / 100;

      orders.push({
        id,
        customerId: o.customerId?.toString() || '',
        customerName,
        customerEmail,
        farmerName,
        items,
        itemsSummary,
        itemsCount,
        total: grossAmount,
        status,
        paymentStatus,
        paymentMethod: o.paymentMethod || 'Cash on Delivery (COD)',
        razorpayOrderId: o.razorpayOrderId || '',
        razorpayPaymentId: o.razorpayPaymentId || '',
        deliveryAddress: o.deliveryAddress || customer?.location || 'Not provided',
        contactPhone: o.contactPhone || customer?.phone || '',
        deliverySlot: o.deliverySlot || 'Tomorrow Morning (7AM - 10AM)',
        orderDate: o.createdAt,
        createdAt: o.createdAt,
        complaintStatus: o.complaintStatus || null,
        complaintNotes: o.complaintNotes || '',
        statusHistory: Array.isArray(o.statusHistory) ? o.statusHistory : [],
      });

      payments.push({
        id: o.razorpayPaymentId || `TXN-${id.slice(-6).toUpperCase()}`,
        orderId: id,
        customerName,
        farmerName,
        paymentMethod: o.paymentMethod || 'Cash on Delivery (COD)',
        razorpayOrderId: o.razorpayOrderId || '',
        razorpayPaymentId: o.razorpayPaymentId || '',
        grossAmount,
        platformFee,
        netPayout,
        status: paymentStatus,
        payoutStatus,
        payoutDate: o.payoutDate || '',
        holdReason: o.holdReason || '',
        createdAt: o.createdAt,
      });
    }

    const reviews = reviewDocs.map((r) => ({
      id: r._id.toString(),
      productId: r.productId?.toString() || '',
      productName: r.productName || 'Product',
      farmerId: r.farmerId?.toString() || '',
      farmerName: r.farmerName || 'Farmer',
      customerId: r.customerId?.toString() || '',
      customerName: r.customerName || 'Customer',
      rating: r.rating || 5,
      comment: r.comment || '',
      status: r.status || 'Approved',
      reportCount: r.reportCount || 0,
      date: dateLabel(r.createdAt),
      createdAt: r.createdAt,
    }));

    const notifications = notificationDocs.map((n) => ({
      id: n._id.toString(),
      title: n.title,
      message: n.message,
      target: n.target || 'all',
      type: n.type || 'announcement',
      readCount: n.readCount || 0,
      sentAt: n.createdAt,
    }));

    return NextResponse.json({
      customers,
      farmers,
      products,
      categories,
      orders,
      payments,
      reviews,
      notifications,
      settings,
      auditLogs: auditDocs.map((log) => log.toJSON()),
    });
  } catch (error) {
    console.error('Admin data loading error:', error);
    return NextResponse.json({ message: 'Unable to load administrator data.' }, { status: 500 });
  }
}
