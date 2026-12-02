import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, trim: true, default: '' },
    customerEmail: { type: String, trim: true, default: '' },
    deliveryAddress: { type: String, trim: true, default: 'Not provided' },
    contactPhone: { type: String, trim: true, default: '' },
    deliverySlot: { type: String, trim: true, default: 'Tomorrow Morning (7AM - 10AM)' },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
        unit: { type: String, required: true },
        farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Farmer' },
        farmerName: { type: String },
        image: { type: String },
      },
    ],
    subtotal: { type: Number, min: 0, default: 0 },
    deliveryFee: { type: Number, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
    paymentMethod: { type: String, trim: true, default: 'Cash on Delivery (COD)' },
    paymentStatus: {
      type: String,
      enum: ['Completed', 'Pending', 'Refunded'],
      default: 'Completed',
    },
    razorpayOrderId: { type: String, trim: true, default: '' },
    razorpayPaymentId: { type: String, trim: true, default: '' },
    razorpaySignature: { type: String, trim: true, default: '' },
    payoutStatus: {
      type: String,
      enum: ['Scheduled', 'Paid', 'On Hold', 'Cancelled'],
      default: 'Scheduled',
    },
    payoutDate: { type: String, default: '' },
    holdReason: { type: String, trim: true, default: '' },
    commissionRate: { type: Number, min: 0, max: 100, default: 10 },
    complaintStatus: {
      type: String,
      enum: [null, 'Open', 'Resolved'],
      default: null,
    },
    complaintNotes: { type: String, trim: true, default: '' },
    statusHistory: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

OrderSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    if (ret.customerId) ret.customerId = ret.customerId.toString();
    if (ret.createdBy) ret.createdBy = ret.createdBy.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
