import mongoose from 'mongoose';

const ReviewSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    productName: { type: String, required: true, trim: true, maxlength: 120 },
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Farmer', default: null, index: true },
    farmerName: { type: String, trim: true, maxlength: 120, default: '' },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, minlength: 3, maxlength: 1000 },
    status: { type: String, enum: ['Approved', 'Flagged'], default: 'Approved', index: true },
    reportCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

ReviewSchema.index({ productId: 1, customerId: 1 }, { unique: true });

ReviewSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    if (ret.productId) ret.productId = ret.productId.toString();
    if (ret.farmerId) ret.farmerId = ret.farmerId.toString();
    if (ret.customerId) ret.customerId = ret.customerId.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.models.Review || mongoose.model('Review', ReviewSchema);
