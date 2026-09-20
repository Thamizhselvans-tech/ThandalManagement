import express from 'express';
import Notification from '../models/Notification.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/notifications
router.get('/', protect, async (req, res) => {
  try {
    let notifs;
    if (req.user.role === 'admin') {
      notifs = await Notification.find({ adminId: req.user.id }).sort({ createdAt: -1 }).lean();
    } else {
      notifs = await Notification.find({ borrowerId: req.user.id }).sort({ createdAt: -1 }).lean();
    }
    const result = notifs.map((n) => ({ ...n, id: n._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', protect, async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', protect, async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? { adminId: req.user.id } : { borrowerId: req.user.id };
    await Notification.updateMany(filter, { read: true });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
