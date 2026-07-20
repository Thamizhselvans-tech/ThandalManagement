import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    reportType: {
      type: String,
      required: true,
      enum: ['collection', 'loan', 'growth', 'unpaid'],
    },
    fileUrl: {
      type: String,
      required: true,
    },
    dataSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    dateGenerated: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Report', reportSchema);
