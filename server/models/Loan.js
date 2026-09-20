import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema(
  {
    // Multi-admin isolation
    adminId: { type: String, required: true },             // Admin's _id (string)
    borrowerId: { type: String, required: true },          // Borrower's _id (string)
    userId: { type: String, default: '' },                 // alias for borrowerId
    createdByAdminId: { type: String, default: '' },

    // Borrower info (denormalized for display)
    customerName: { type: String, default: '' },
    borrowerUsername: { type: String, default: '' },
    borrowerEmail: { type: String, default: '' },
    customerPhone: { type: String, default: '' },
    borrowerPhone: { type: String, default: '' },

    // Loan amounts
    amount: { type: Number, required: true },
    loanAmount: { type: Number, default: 0 },
    monthlyPayment: { type: Number, required: true },
    monthlyAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    interestAmount: { type: Number, default: 0 },
    paidAmount: { type: Number, default: 0 },
    remainingBalance: { type: Number, default: 0 },
    fineAmount: { type: Number, default: 0 },

    // Terms
    durationMonths: { type: Number, required: true },
    loanDuration: { type: Number, default: 0 },
    interestModel: { type: String, enum: ['30_per_1000', '50_per_1000', 'simple', 'compound', 'custom'], default: '30_per_1000' },
    interestType: { type: String, default: '30_per_1000' },
    customInterestRate: { type: Number, default: 0 },
    interestRate: { type: Number, default: 0 },

    // Dates
    startDate: { type: String, default: '' },
    endDate: { type: String, default: '' },
    dueDate: { type: String, default: '' },

    // Status
    status: { type: String, enum: ['active', 'completed', 'defaulted', 'pending_agreement'], default: 'active' },
    loanStatus: { type: String, enum: ['active', 'settled', 'defaulted', 'pending_agreement'], default: 'active' },
  },
  { timestamps: true }
);

// Indexes for multi-admin isolation
loanSchema.index({ adminId: 1 });
loanSchema.index({ borrowerId: 1 });
loanSchema.index({ status: 1 });

export default mongoose.model('Loan', loanSchema);
