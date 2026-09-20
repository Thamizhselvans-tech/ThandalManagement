import mongoose from 'mongoose';

const fineSchema = new mongoose.Schema(
  {
    adminId: { type: String, required: true },
    borrowerId: { type: String, required: true },
    userId: { type: String, default: '' },
    loanId: { type: String, required: true },

    // Fine info (denormalized)
    customerName: { type: String, default: '' },
    borrowerUsername: { type: String, default: '' },

    amount: { type: Number, required: true },
    fineAmount: { type: Number, default: 0 },
    reason: { type: String, required: true },
    daysLate: { type: Number, default: 0 },

    status: { type: String, enum: ['active', 'waived', 'paid'], default: 'active' },
    createdAt: { type: String, default: () => new Date().toISOString().split('T')[0] },
    updatedAt: { type: String, default: '' },
  },
  { timestamps: true }
);

fineSchema.index({ adminId: 1 });
fineSchema.index({ borrowerId: 1 });
fineSchema.index({ loanId: 1 });
fineSchema.index({ status: 1 });

export default mongoose.model('Fine', fineSchema);
