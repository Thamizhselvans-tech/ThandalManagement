import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const historyOwnerSchema = new mongoose.Schema(
  {
    username: { type: String, default: 'Thamizhprabha_0911', unique: true },
    password: { type: String, required: true, select: false },
    role: { type: String, default: 'history_owner' },
    isInitialPassword: { type: Boolean, default: true },
  },
  { timestamps: true }
);

historyOwnerSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

historyOwnerSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('HistoryOwner', historyOwnerSchema);
