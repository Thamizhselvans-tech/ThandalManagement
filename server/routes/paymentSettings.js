import express from 'express';
import PaymentSettings from '../models/PaymentSettings.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/payment-settings/:adminId — public (for borrowers to fetch admin QR/UPI)
router.get('/:adminId', protect, async (req, res) => {
  try {
    let settings = await PaymentSettings.findOne({ adminId: req.params.adminId }).lean();
    if (!settings) {
      return res.status(404).json({ success: false, message: 'Payment settings not found for this admin.' });
    }
    res.json({ success: true, data: { ...settings, id: settings._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/payment-settings — Admin updates their own settings
router.put('/', protect, adminOnly, async (req, res) => {
  try {
    const adminId = req.user.id;
    const settings = await PaymentSettings.findOneAndUpdate(
      { adminId },
      { ...req.body, adminId, updatedAt: new Date().toISOString(), updatedBy: adminId },
      { upsert: true, new: true }
    );
    res.json({ success: true, data: { ...settings.toObject(), id: settings._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
