import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    // Core identity
    username: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true, minlength: 4, select: false },

    // Role: 'admin' | 'borrower' | 'history_owner'
    role: { type: String, enum: ['admin', 'borrower', 'history_owner'], default: 'borrower' },

    // Admin-specific
    adminId: { type: String, default: '' },           // UID of the admin who manages this borrower
    businessName: { type: String, default: '' },
    profilePhoto: { type: String, default: '' },
    language: { type: String, enum: ['English', 'Tamil'], default: 'English' },

    // Account state
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    accountStatus: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
    isActive: { type: Boolean, default: true },
    hasAcceptedTerms: { type: Boolean, default: false },
    agreementStatus: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    agreementVersion: { type: String, default: 'v1.0' },
    termsVersion: { type: String, default: 'v1.0' },
    isInitialPassword: { type: Boolean, default: false },

    // Timestamps (extra fields for compatibility)
    createdAt: { type: String, default: () => new Date().toISOString().split('T')[0] },
  },
  { timestamps: true }
);

// High-performance compound indexes for login lookup
userSchema.index({ role: 1, email: 1 });
userSchema.index({ role: 1, phone: 1 });
userSchema.index({ role: 1, username: 1 });
userSchema.index({ adminId: 1 });

// Hash password before save (optimized salt rounds for speed without sacrificing security)
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(8);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', userSchema);
