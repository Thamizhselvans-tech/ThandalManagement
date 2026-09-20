import mongoose from 'mongoose';

const digitalSeatSchema = new mongoose.Schema(
  {
    adminId: { type: String, required: true },
    borrowerId: { type: String, required: true },
    userId: { type: String, default: '' },
    loanId: { type: String, required: true },
    paymentId: { type: String, required: true },

    // Serial number per admin (001, 002, 003...)
    serialNumber: { type: String, required: true },
    seatNumber: { type: String, default: '' },
    receiptNumber: { type: String, default: '' },

    // Borrower info (denormalized)
    borrowerName: { type: String, required: true },
    customerName: { type: String, default: '' },
    borrowerUsername: { type: String, default: '' },

    // Payment info
    amount: { type: Number, required: true },
    date: { type: String, default: () => new Date().toISOString().split('T')[0] },
    paymentMethod: { type: String, default: 'UPI' },
    paymentMode: { type: String, default: 'UPI' },
    transactionId: { type: String, default: '' },

    // Verification
    verificationStatus: { type: String, enum: ['verified'], default: 'verified' },
    status: { type: String, enum: ['verified'], default: 'verified' },
    adminSignature: { type: String, default: '' },
    adminSignatureUrl: { type: String, default: '' },
    verifiedBy: { type: String, default: '' },
    verifiedAt: { type: String, default: '' },
  },
  { timestamps: true }
);

digitalSeatSchema.index({ adminId: 1 });
digitalSeatSchema.index({ borrowerId: 1 });
digitalSeatSchema.index({ loanId: 1 });

export default mongoose.model('DigitalSeat', digitalSeatSchema);
