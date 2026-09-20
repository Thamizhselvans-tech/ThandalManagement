import mongoose from 'mongoose';

const loginHistorySchema = new mongoose.Schema(
  {
    userId: { type: String, default: '' },
    username: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    role: { type: String, enum: ['admin', 'borrower', 'history_owner'], default: 'borrower' },
    status: { type: String, enum: ['success', 'failed'], default: 'success' },
    failureReason: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
    deviceInfo: { type: String, default: '' },
    timestamp: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

loginHistorySchema.index({ userId: 1 });
loginHistorySchema.index({ role: 1 });
loginHistorySchema.index({ status: 1 });

export default mongoose.model('LoginHistory', loginHistorySchema);
