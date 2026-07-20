import mongoose from 'mongoose';

const agreementSchema = new mongoose.Schema(
  {
    loanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Loan',
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    signatureUrl: {
      type: String,
      required: true, // Stores the base64 SVG path or signature image path
    },
    agreed: {
      type: Boolean,
      required: true,
      validate: {
        validator: function (v) {
          return v === true;
        },
        message: 'You must agree to the Terms & Conditions',
      },
    },
    pdfUrl: {
      type: String,
      default: '',
    },
    signedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Agreement', agreementSchema);
