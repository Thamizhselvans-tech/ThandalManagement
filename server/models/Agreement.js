import mongoose from 'mongoose';

const agreementSchema = new mongoose.Schema(
  {
    adminId: { type: String, default: '' },
    borrowerId: { type: String, required: true },
    userId: { type: String, default: '' },

    username: { type: String, required: true },
    borrowerUsername: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    loanId: { type: String, default: '' },

    // Clauses accepted
    clauses: [{ type: String }],
    allClausesAccepted: { type: Boolean, default: false },

    // Verification
    verificationMethod: { type: String, enum: ['Digital Signature', 'SMS OTP'], default: 'SMS OTP' },
    otpVerified: { type: Boolean, default: false },
    signatureUrl: { type: String, default: '' },
    signatureType: { type: String, enum: ['drawn', 'typed'], default: 'typed' },

    language: { type: String, enum: ['English', 'Tamil'], default: 'English' },
    pdfUrl: { type: String, default: '' },
    agreedAt: { type: String, default: () => new Date().toISOString() },
    status: { type: String, enum: ['pending', 'signed', 'expired'], default: 'signed' },
  },
  { timestamps: true }
);

agreementSchema.index({ adminId: 1 });
agreementSchema.index({ borrowerId: 1 });

export default mongoose.model('Agreement', agreementSchema);
