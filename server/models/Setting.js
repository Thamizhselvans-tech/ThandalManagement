import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    theme: {
      type: String,
      enum: ['dark', 'light'],
      default: 'light',
    },
    fontSize: {
      type: Number,
      default: 14,
    },
    adminSignatureUrl: {
      type: String,
      default: '', // Stores the base64 or URL of the admin signature
    },
    businessDetails: {
      name: {
        type: String,
        default: 'Thamizh Thandal Services',
      },
      address: {
        type: String,
        default: 'Chennai, Tamil Nadu',
      },
      upiId: {
        type: String,
        default: 'thamizhprabha@upi',
      },
    },
    whatsappApiKey: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Setting', settingSchema);
