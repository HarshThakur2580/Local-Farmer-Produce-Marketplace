import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema(
  {
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true }, // admin or system
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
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
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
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
