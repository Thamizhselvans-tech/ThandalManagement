import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    adminId: { type: String, required: true },
    borrowerId: { type: String, required: true },
    userId: { type: String, default: '' },
    loanId: { type: String, required: true },

    // Borrower info (denormalized)
    customerName: { type: String, default: '' },
    borrowerUsername: { type: String, default: '' },

    // Payment details
    amount: { type: Number, required: true },
    dueDate: { type: String, default: '' },
    paymentDate: { type: String, default: '' },
    paymentMode: { type: String, enum: ['UPI', 'Cash', 'Bank Transfer', 'Pending'], default: 'Pending' },
    paymentMethod: { type: String, enum: ['UPI', 'Cash', 'Bank Transfer', 'Pending'], default: 'Pending' },

    // Verification
    status: { type: String, enum: ['paid', 'pending', 'late'], default: 'pending' },
    paymentStatus: { type: String, enum: ['pending', 'verified', 'rejected', 'paid'], default: 'pending' },
    transactionId: { type: String, default: '' },
    screenshotUrl: { type: String, default: '' },
    receiptUrl: { type: String, default: '' },
    receiptImage: { type: String, default: '' },
    rejectionReason: { type: String, default: '' },
    verifiedByAdminId: { type: String, default: '' },
    verifiedAt: { type: String, default: '' },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: '' },
  },
  { timestamps: true }
);

paymentSchema.index({ adminId: 1 });
paymentSchema.index({ borrowerId: 1 });
paymentSchema.index({ loanId: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ paymentStatus: 1 });

export default mongoose.model('Payment', paymentSchema);
