import mongoose from 'mongoose';

const paymentSettingsSchema = new mongoose.Schema(
  {
    adminId: { type: String, required: true, unique: true },

    // UPI / Payment details
    upiId: { type: String, default: '' },
    adminUpiId: { type: String, default: '' },
    adminUpiName: { type: String, default: '' },

    // QR Code
    qrCodeUrl: { type: String, default: '' },
    adminQrCodeUrl: { type: String, default: '' },

    // Digital Signature
    adminSignature: { type: String, default: '' },
    adminSignatureUrl: { type: String, default: '' },

    updatedAt: { type: String, default: '' },
    updatedBy: { type: String, default: '' },
  },
  { timestamps: true }
);

paymentSettingsSchema.index({ adminId: 1 });

export default mongoose.model('PaymentSettings', paymentSettingsSchema);
