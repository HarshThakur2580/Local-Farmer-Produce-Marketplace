import mongoose from 'mongoose';

const PlatformSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    platformName: { type: String, trim: true, default: 'Farm Fresh Market' },
    platformCommissionRate: { type: Number, min: 0, max: 100, default: 10 },
    minFarmerPayoutThreshold: { type: Number, min: 1, default: 500 },
    freeDeliveryThreshold: { type: Number, min: 0, default: 199 },
    defaultDeliveryFee: { type: Number, min: 0, default: 30 },
    autoApproveFarmers: { type: Boolean, default: false },
    autoApproveProducts: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
    supportEmail: { type: String, trim: true, default: 'officialharsh2580@gmail.com' },
    supportPhone: { type: String, trim: true, default: '+91 98765 43210' },
  },
  { timestamps: true }
);

PlatformSettingsSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.key;
    return ret;
  },
});

export default mongoose.models.PlatformSettings || mongoose.model('PlatformSettings', PlatformSettingsSchema);
