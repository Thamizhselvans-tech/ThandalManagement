import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    loanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Loan',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    paymentDate: {
      type: Date,
    },
    paymentMode: {
      type: String,
      enum: ['UPI', 'Cash', 'Bank Transfer', 'Pending'],
      default: 'Pending',
    },
    status: {
      type: String,
      enum: ['paid', 'pending', 'late'],
      default: 'pending',
    },
    receiptUrl: {
      type: String,
      default: '',
    },
    adminSignatureUrl: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Payment', paymentSchema);
