import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import Farmer from '@/models/Farmer';
import Product from '@/models/Product';
import Category from '@/models/Category';
import Order from '@/models/Order';
import Review from '@/models/Review';
import Notification from '@/models/Notification';
import PlatformSettings from '@/models/PlatformSettings';
import AuditLog from '@/models/AuditLog';
import { verifyServerAdminAuth } from '@/lib/server/adminService';
import { recalculateProductAndFarmerRatings } from '@/lib/server/ratings';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || `cat-${Date.now()}`;
}

async function writeAudit(admin, action, target, details) {
  try {
    await AuditLog.create({
      adminName: admin?.name || 'Super Administrator',
      action,
      target,
      details,
      ipAddress: 'server-verified',
    });
  } catch (error) {
    console.error('Audit write error:', error);
  }
}

export async function POST(request) {
  const auth = await verifyServerAdminAuth();
  if (!auth.authorized) {
    return NextResponse.json({ message: auth.error }, { status: 401 });
  }

  try {
    await dbConnect();
    const body = await request.json();
    const { type, payload = {} } = body || {};

    switch (type) {
      case 'TOGGLE_SUSPEND_CUSTOMER': {
        if (!mongoose.isValidObjectId(payload.customerId)) {
          return NextResponse.json({ message: 'Invalid customer ID.' }, { status: 400 });
        }
        const user = await User.findById(payload.customerId);
        if (!user) return NextResponse.json({ message: 'Customer not found.' }, { status: 404 });

        const nextStatus = user.status === 'Suspended' ? 'Active' : 'Suspended';
        const reason = nextStatus === 'Suspended' ? String(payload.reason || 'Administrative action').trim() : '';
        user.status = nextStatus;
        user.suspensionReason = reason;
        await user.save();

        await writeAudit(
          auth.admin,
          nextStatus === 'Suspended' ? 'CUSTOMER_SUSPEND' : 'CUSTOMER_REACTIVATE',
          `Customer: ${user.fullName} (${user.email})`,
          nextStatus === 'Suspended' ? `Suspended. Reason: ${reason}` : 'Account reactivated'
        );
        return NextResponse.json({ ok: true, status: nextStatus });
      }

      case 'UPDATE_CUSTOMER_ADDRESS': {
        if (!mongoose.isValidObjectId(payload.customerId)) {
          return NextResponse.json({ message: 'Invalid customer ID.' }, { status: 400 });
        }
        const address = String(payload.address || '').trim();
        const user = await User.findByIdAndUpdate(
          payload.customerId,
          { $set: { location: address } },
          { new: true }
        );
        if (!user) return NextResponse.json({ message: 'Customer not found.' }, { status: 404 });

        await writeAudit(auth.admin, 'CUSTOMER_UPDATE', `Customer: ${user.fullName}`, 'Updated address/profile info');
        return NextResponse.json({ ok: true });
      }

      case 'APPROVE_FARMER': {
        if (!mongoose.isValidObjectId(payload.farmerId)) {
          return NextResponse.json({ message: 'Invalid farmer ID.' }, { status: 400 });
        }
        const farmer = await Farmer.findByIdAndUpdate(
          payload.farmerId,
          {
            $set: {
              status: 'Approved',
              isVerified: true,
              badge: 'Verified Farmer',
              rejectionReason: '',
              suspensionReason: '',
            },
          },
          { new: true }
        );
        if (!farmer) return NextResponse.json({ message: 'Farmer not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'FARMER_APPROVE',
          `Farmer: ${farmer.name} (${farmer.farmName})`,
          'Application verified and approved.'
        );
        return NextResponse.json({ ok: true });
      }

      case 'REJECT_FARMER': {
        if (!mongoose.isValidObjectId(payload.farmerId)) {
          return NextResponse.json({ message: 'Invalid farmer ID.' }, { status: 400 });
        }
        const reason = String(payload.reason || 'Document verification failed').trim();
        const farmer = await Farmer.findByIdAndUpdate(
          payload.farmerId,
          { $set: { status: 'Rejected', isVerified: false, rejectionReason: reason } },
          { new: true }
        );
        if (!farmer) return NextResponse.json({ message: 'Farmer not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'FARMER_REJECT',
          `Farmer: ${farmer.name} (${farmer.farmName})`,
          `Rejected. Reason: ${reason}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'TOGGLE_SUSPEND_FARMER': {
        if (!mongoose.isValidObjectId(payload.farmerId)) {
          return NextResponse.json({ message: 'Invalid farmer ID.' }, { status: 400 });
        }
        const farmer = await Farmer.findById(payload.farmerId);
        if (!farmer) return NextResponse.json({ message: 'Farmer not found.' }, { status: 404 });

        const currentStatus = farmer.status || (farmer.isVerified ? 'Approved' : 'Pending');
        const nextStatus = currentStatus === 'Approved' ? 'Suspended' : 'Approved';
        const reason = nextStatus === 'Suspended' ? String(payload.reason || 'Compliance check required').trim() : '';

        farmer.status = nextStatus;
        farmer.isVerified = nextStatus === 'Approved';
        farmer.badge = nextStatus === 'Suspended' ? 'Suspended' : 'Verified Farmer';
        farmer.suspensionReason = reason;
        await farmer.save();

        await Product.updateMany(
          { farmerId: farmer._id, status: { $in: ['active', 'inactive'] } },
          { $set: { status: nextStatus === 'Suspended' ? 'inactive' : 'active' } }
        );

        await writeAudit(
          auth.admin,
          nextStatus === 'Suspended' ? 'FARMER_SUSPEND' : 'FARMER_REACTIVATE',
          `Farmer: ${farmer.name} (${farmer.farmName})`,
          nextStatus === 'Suspended' ? `Suspension applied. Reason: ${reason}` : 'Account reactivated.'
        );
        return NextResponse.json({ ok: true, status: nextStatus });
      }

      case 'APPROVE_PRODUCT': {
        if (!mongoose.isValidObjectId(payload.productId)) {
          return NextResponse.json({ message: 'Invalid product ID.' }, { status: 400 });
        }
        const product = await Product.findByIdAndUpdate(
          payload.productId,
          { $set: { status: 'active', rejectionReason: '' } },
          { new: true }
        );
        if (!product) return NextResponse.json({ message: 'Product not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'PRODUCT_APPROVE',
          `Product: ${product.name}`,
          `Approved for sale by farmer ${product.farmerName}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'REJECT_PRODUCT': {
        if (!mongoose.isValidObjectId(payload.productId)) {
          return NextResponse.json({ message: 'Invalid product ID.' }, { status: 400 });
        }
        const reason = String(payload.reason || 'Quality check failed').trim();
        const product = await Product.findByIdAndUpdate(
          payload.productId,
          { $set: { status: 'rejected', rejectionReason: reason } },
          { new: true }
        );
        if (!product) return NextResponse.json({ message: 'Product not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'PRODUCT_REJECT',
          `Product: ${product.name}`,
          `Rejected. Reason: ${reason}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'UPDATE_PRODUCT': {
        if (!mongoose.isValidObjectId(payload.productId)) {
          return NextResponse.json({ message: 'Invalid product ID.' }, { status: 400 });
        }
        const price = Number(payload.price);
        const stock = Number(payload.stock);
        if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
          return NextResponse.json({ message: 'Provide valid positive price and non-negative whole-number stock.' }, { status: 400 });
        }
        const product = await Product.findByIdAndUpdate(
          payload.productId,
          { $set: { price, stock } },
          { new: true }
        );
        if (!product) return NextResponse.json({ message: 'Product not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'PRODUCT_UPDATE',
          `Product: ${product.name}`,
          `Updated Price: ₹${price}, Stock: ${stock}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'DELETE_PRODUCT': {
        if (!mongoose.isValidObjectId(payload.productId)) {
          return NextResponse.json({ message: 'Invalid product ID.' }, { status: 400 });
        }
        const product = await Product.findByIdAndDelete(payload.productId);
        if (!product) return NextResponse.json({ message: 'Product not found.' }, { status: 404 });
        await Review.deleteMany({ productId: product._id });

        // Clean up cloud image in ImageKit.io if stored there
        const imageKitPrivateKey = (process.env.IMAGEKIT_PRIVATE_KEY || '').trim();
        if (product.imageFileId && imageKitPrivateKey) {
          const authHeader = Buffer.from(`${imageKitPrivateKey}:`).toString('base64');
          fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(product.imageFileId)}`, {
            method: 'DELETE',
            headers: { Authorization: `Basic ${authHeader}` },
          }).catch((err) => console.error('ImageKit file cleanup failed:', err));
        }

        await writeAudit(
          auth.admin,
          'PRODUCT_DELETE',
          `Product: ${product.name}`,
          'Removed product listing from platform'
        );
        return NextResponse.json({ ok: true });
      }

      case 'ADD_CATEGORY': {
        const name = String(payload.name || '').trim();
        if (!name) return NextResponse.json({ message: 'Category name is required.' }, { status: 400 });
        const slug = slugify(payload.slug || name);
        const description = String(payload.description || 'Agricultural product category.').trim();

        const cat = await Category.findOneAndUpdate(
          { slug },
          { $set: { name, slug, description, status: 'Active' } },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        await writeAudit(
          auth.admin,
          'CATEGORY_CREATE',
          `Category: ${cat.name}`,
          `Created category slug /${cat.slug}`
        );
        return NextResponse.json({ ok: true, category: cat.toJSON() });
      }

      case 'UPDATE_CATEGORY': {
        const name = String(payload.name || '').trim();
        if (!name) return NextResponse.json({ message: 'Category name is required.' }, { status: 400 });
        const slug = slugify(payload.slug || name);
        const description = String(payload.description || 'Agricultural product category.').trim();
        const previousName = String(payload.previousName || '').trim();

        let cat;
        if (mongoose.isValidObjectId(payload.categoryId)) {
          const existing = await Category.findById(payload.categoryId);
          const oldName = existing?.name || previousName;
          cat = await Category.findByIdAndUpdate(
            payload.categoryId,
            { $set: { name, slug, description } },
            { new: true }
          );
          if (oldName && oldName !== name) {
            const escaped = oldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            await Product.updateMany(
              { category: { $regex: `^${escaped}$`, $options: 'i' } },
              { $set: { category: name } }
            );
          }
        } else {
          cat = await Category.findOneAndUpdate(
            { slug },
            { $set: { name, slug, description, status: 'Active' } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
          if (previousName && previousName !== name) {
            const escaped = previousName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            await Product.updateMany(
              { category: { $regex: `^${escaped}$`, $options: 'i' } },
              { $set: { category: name } }
            );
          }
        }

        await writeAudit(auth.admin, 'CATEGORY_UPDATE', `Category: ${name}`, 'Updated category details');
        return NextResponse.json({ ok: true, category: cat?.toJSON() });
      }

      case 'DELETE_CATEGORY': {
        const name = String(payload.name || '').trim();
        if (mongoose.isValidObjectId(payload.categoryId)) {
          await Category.findByIdAndDelete(payload.categoryId);
        } else if (name) {
          await Category.deleteOne({ name });
        }
        await writeAudit(auth.admin, 'CATEGORY_DELETE', `Category: ${name || payload.categoryId}`, 'Deleted product category');
        return NextResponse.json({ ok: true });
      }

      case 'UPDATE_ORDER_STATUS': {
        if (!mongoose.isValidObjectId(payload.orderId)) {
          return NextResponse.json({ message: 'Invalid order ID.' }, { status: 400 });
        }
        const normalized = String(payload.newStatus || '').trim().toLowerCase();
        if (!['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(normalized)) {
          return NextResponse.json({ message: 'Invalid order status.' }, { status: 400 });
        }

        const order = await Order.findById(payload.orderId);
        if (!order) return NextResponse.json({ message: 'Order not found.' }, { status: 404 });

        const previousStatus = order.status;
        order.status = normalized;

        // Restore stock if cancelling an active order
        if (normalized === 'cancelled' && previousStatus !== 'cancelled') {
          for (const item of order.items || []) {
            if (item.productId) {
              await Product.findByIdAndUpdate(item.productId, { $inc: { stock: Number(item.quantity || 0) } });
            }
          }
          order.payoutStatus = 'Cancelled';
        } else if (previousStatus === 'cancelled' && normalized !== 'cancelled') {
          // Re-deduct stock if restoring a previously cancelled order
          for (const item of order.items || []) {
            if (item.productId) {
              const qty = Number(item.quantity || 0);
              const updated = await Product.findOneAndUpdate(
                { _id: item.productId, stock: { $gte: qty } },
                { $inc: { stock: -qty } }
              );
              if (!updated) {
                return NextResponse.json(
                  { message: `Insufficient stock to restore "${item.name}" on this order.` },
                  { status: 409 }
                );
              }
            }
          }
          if (order.payoutStatus === 'Cancelled') {
            order.payoutStatus = 'Scheduled';
          }
        }

        order.statusHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
        order.statusHistory.push({
          status: normalized,
          note: `Updated from ${previousStatus} to ${normalized} by Super Admin`,
          timestamp: new Date(),
        });

        await order.save();
        await writeAudit(
          auth.admin,
          'ORDER_STATUS_UPDATE',
          `Order: ${order._id.toString()}`,
          `Status updated from ${previousStatus} to ${normalized}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'RESOLVE_ORDER_COMPLAINT': {
        if (!mongoose.isValidObjectId(payload.orderId)) {
          return NextResponse.json({ message: 'Invalid order ID.' }, { status: 400 });
        }
        const notes = String(payload.resolutionNotes || 'Resolved by Super Admin').trim();
        const order = await Order.findByIdAndUpdate(
          payload.orderId,
          { $set: { complaintStatus: 'Resolved', complaintNotes: notes } },
          { new: true }
        );
        if (!order) return NextResponse.json({ message: 'Order not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'COMPLAINT_RESOLVE',
          `Order: ${order._id.toString()}`,
          `Complaint resolved. Notes: ${notes}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'PROCESS_REFUND': {
        if (!mongoose.isValidObjectId(payload.orderId)) {
          return NextResponse.json({ message: 'Invalid order ID.' }, { status: 400 });
        }
        const order = await Order.findById(payload.orderId);
        if (!order) return NextResponse.json({ message: 'Order not found.' }, { status: 404 });

        if (order.status !== 'cancelled') {
          for (const item of order.items || []) {
            if (item.productId) {
              await Product.findByIdAndUpdate(item.productId, { $inc: { stock: Number(item.quantity || 0) } });
            }
          }
        }

        order.paymentStatus = 'Refunded';
        order.payoutStatus = 'Cancelled';
        order.status = 'cancelled';
        order.statusHistory = Array.isArray(order.statusHistory) ? order.statusHistory : [];
        order.statusHistory.push({
          status: 'cancelled',
          note: `Full refund of ₹${order.total} processed by Super Admin`,
          timestamp: new Date(),
        });

        await order.save();

        await writeAudit(
          auth.admin,
          'PAYMENT_REFUND',
          `Order: ${order._id.toString()}`,
          `Refund of ₹${order.total} processed to ${order.customerName || 'customer'}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'RELEASE_PAYOUT': {
        if (!mongoose.isValidObjectId(payload.orderId)) {
          return NextResponse.json({ message: 'Invalid order ID.' }, { status: 400 });
        }
        const payoutDate = new Date().toISOString().split('T')[0];
        const order = await Order.findByIdAndUpdate(
          payload.orderId,
          { $set: { payoutStatus: 'Paid', payoutDate, holdReason: '' } },
          { new: true }
        );
        if (!order) return NextResponse.json({ message: 'Order not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'PAYOUT_RELEASE',
          `Order: ${order._id.toString()}`,
          `Released farmer payout on ${payoutDate}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'HOLD_PAYOUT': {
        if (!mongoose.isValidObjectId(payload.orderId)) {
          return NextResponse.json({ message: 'Invalid order ID.' }, { status: 400 });
        }
        const reason = String(payload.reason || 'Quality dispute verification pending').trim();
        const order = await Order.findByIdAndUpdate(
          payload.orderId,
          { $set: { payoutStatus: 'On Hold', holdReason: reason } },
          { new: true }
        );
        if (!order) return NextResponse.json({ message: 'Order not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'PAYOUT_HOLD',
          `Order: ${order._id.toString()}`,
          `Payout placed on hold. Reason: ${reason}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'MODERATE_REVIEW': {
        if (!mongoose.isValidObjectId(payload.reviewId)) {
          return NextResponse.json({ message: 'Invalid review ID.' }, { status: 400 });
        }
        const newStatus = payload.newStatus === 'Flagged' ? 'Flagged' : 'Approved';
        const review = await Review.findByIdAndUpdate(
          payload.reviewId,
          { $set: { status: newStatus } },
          { new: true }
        );
        if (!review) return NextResponse.json({ message: 'Review not found.' }, { status: 404 });

        await recalculateProductAndFarmerRatings(review.productId, review.farmerId);
        await writeAudit(
          auth.admin,
          'REVIEW_MODERATE',
          `Review: ${review._id.toString()}`,
          `Review status set to ${newStatus}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'DELETE_REVIEW': {
        if (!mongoose.isValidObjectId(payload.reviewId)) {
          return NextResponse.json({ message: 'Invalid review ID.' }, { status: 400 });
        }
        const review = await Review.findByIdAndDelete(payload.reviewId);
        if (!review) return NextResponse.json({ message: 'Review not found.' }, { status: 404 });

        await recalculateProductAndFarmerRatings(review.productId, review.farmerId);
        await writeAudit(
          auth.admin,
          'REVIEW_DELETE',
          `Review: ${review._id.toString()}`,
          `Deleted customer review for ${review.productName}`
        );
        return NextResponse.json({ ok: true });
      }

      case 'BROADCAST_NOTIFICATION': {
        const title = String(payload.title || '').trim();
        const message = String(payload.message || '').trim();
        const target = ['all', 'customers', 'farmers'].includes(payload.target) ? payload.target : 'all';
        const notifType = ['announcement', 'alert', 'system'].includes(payload.type) ? payload.type : 'announcement';

        if (!title || !message) {
          return NextResponse.json({ message: 'Title and message are required.' }, { status: 400 });
        }

        const userFilter =
          target === 'customers'
            ? { accountType: 'customer' }
            : target === 'farmers'
            ? { accountType: 'farmer' }
            : {};
        const readCount = await User.countDocuments(userFilter);

        const notif = await Notification.create({
          title,
          message,
          target,
          type: notifType,
          readCount,
          sentBy: auth.admin?.name || 'Super Administrator',
        });

        await writeAudit(
          auth.admin,
          'BROADCAST_NOTIFICATION',
          `Announcement: ${title}`,
          `Sent to audience: ${target} (${readCount} accounts)`
        );
        return NextResponse.json({ ok: true, notification: notif.toJSON() });
      }

      case 'DELETE_NOTIFICATION': {
        if (!mongoose.isValidObjectId(payload.notificationId)) {
          return NextResponse.json({ message: 'Invalid notification ID.' }, { status: 400 });
        }
        const deleted = await Notification.findByIdAndDelete(payload.notificationId);
        if (!deleted) return NextResponse.json({ message: 'Notification not found.' }, { status: 404 });

        await writeAudit(
          auth.admin,
          'NOTIFICATION_DELETE',
          `Announcement: ${deleted.title}`,
          'Removed broadcast notification'
        );
        return NextResponse.json({ ok: true });
      }

      case 'UPDATE_SETTINGS': {
        const updates = {
          platformName: String(payload.platformName || 'Farm Fresh Market').trim(),
          platformCommissionRate: Math.min(100, Math.max(0, Number(payload.platformCommissionRate ?? 10))),
          minFarmerPayoutThreshold: Math.max(1, Number(payload.minFarmerPayoutThreshold ?? 500)),
          freeDeliveryThreshold: Math.max(0, Number(payload.freeDeliveryThreshold ?? 199)),
          defaultDeliveryFee: Math.max(0, Number(payload.defaultDeliveryFee ?? 30)),
          autoApproveFarmers: Boolean(payload.autoApproveFarmers),
          autoApproveProducts: Boolean(payload.autoApproveProducts),
          maintenanceMode: Boolean(payload.maintenanceMode),
          supportEmail: String(payload.supportEmail || 'officialharsh2580@gmail.com').trim(),
          supportPhone: String(payload.supportPhone || '+91 98765 43210').trim(),
        };

        const settings = await PlatformSettings.findOneAndUpdate(
          { key: 'default' },
          { $set: updates },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        await writeAudit(
          auth.admin,
          'SETTINGS_UPDATE',
          'Platform Settings',
          `Commission: ${updates.platformCommissionRate}%, Free delivery: ₹${updates.freeDeliveryThreshold}, Maintenance: ${updates.maintenanceMode ? 'ON' : 'OFF'}`
        );
        return NextResponse.json({ ok: true, settings: settings.toJSON() });
      }

      default:
        return NextResponse.json({ message: `Unknown admin action: ${type}` }, { status: 400 });
    }
  } catch (error) {
    console.error('Admin action error:', error);
    return NextResponse.json({ message: 'Unable to execute admin action.' }, { status: 500 });
  }
}
