import mongoose from 'mongoose';

const loanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: [true, 'Please add a loan amount'],
    },
    durationMonths: {
      type: Number,
      required: [true, 'Please add loan duration in months'],
    },
    interestModel: {
      type: String,
      enum: ['30_per_1000', '50_per_1000', 'simple', 'compound', 'custom'],
      required: true,
    },
    customInterestRate: {
      type: Number,
      default: 0, // In percentage per annum
    },
    monthlyPayment: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    finePolicy: {
      dailyFine: {
        type: Number,
        default: 10, // Default fine amount per day late
      },
      gracePeriodDays: {
        type: Number,
        default: 5, // Default grace period in days before fine applies
      },
    },
    status: {
      type: String,
      enum: ['pending_agreement', 'active', 'completed', 'defaulted'],
      default: 'pending_agreement',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Loan', loanSchema);
