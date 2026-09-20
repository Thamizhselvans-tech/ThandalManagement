import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    adminId: { type: String, default: '' },
    borrowerId: { type: String, default: '' },
    userId: { type: String, default: '' },

    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['loan_assigned', 'payment_submitted', 'payment_approved', 'payment_rejected', 'fine_reminder', 'loan_completion', 'system'],
      default: 'system',
    },
    date: { type: String, default: () => new Date().toISOString().split('T')[0] },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ borrowerId: 1 });
notificationSchema.index({ adminId: 1 });
notificationSchema.index({ read: 1 });

export default mongoose.model('Notification', notificationSchema);
