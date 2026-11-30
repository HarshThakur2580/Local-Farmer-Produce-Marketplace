import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 1500 },
    target: { type: String, enum: ['all', 'customers', 'farmers'], default: 'all', index: true },
    type: { type: String, enum: ['announcement', 'alert', 'system'], default: 'announcement' },
    readCount: { type: Number, min: 0, default: 0 },
    sentBy: { type: String, trim: true, default: 'Super Administrator' },
  },
  { timestamps: true }
);

NotificationSchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    ret.sentAt = ret.createdAt;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
