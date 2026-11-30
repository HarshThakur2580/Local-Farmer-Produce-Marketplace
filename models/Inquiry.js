import mongoose from 'mongoose';

const InquirySchema = new mongoose.Schema(
  {
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Farmer', required: true, index: true },
    farmerName: { type: String, required: true, trim: true, maxlength: 120 },
    farmName: { type: String, required: true, trim: true, maxlength: 120 },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    senderName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    senderContact: { type: String, required: true, trim: true, minlength: 4, maxlength: 160 },
    subject: { type: String, trim: true, maxlength: 120, default: 'General Inquiry' },
    message: { type: String, required: true, trim: true, minlength: 5, maxlength: 1500 },
    status: { type: String, enum: ['Unread', 'Replied', 'Archived'], default: 'Unread', index: true },
    farmerReply: { type: String, trim: true, maxlength: 1500, default: '' },
    repliedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

InquirySchema.set('toJSON', {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    if (ret.farmerId) ret.farmerId = ret.farmerId.toString();
    if (ret.senderId) ret.senderId = ret.senderId.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.models.Inquiry || mongoose.model('Inquiry', InquirySchema);
