import express from 'express';
import Agreement from '../models/Agreement.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/agreements
router.get('/', protect, async (req, res) => {
  try {
    let agreements;
    if (req.user.role === 'admin') {
      agreements = await Agreement.find({ adminId: req.user.id }).lean();
    } else {
      agreements = await Agreement.find({ borrowerId: req.user.id }).lean();
    }
    const result = agreements.map((a) => ({ ...a, id: a._id.toString(), agreementId: a._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/agreements
router.post('/', protect, async (req, res) => {
  try {
    const agreement = await Agreement.create({
      ...req.body,
      borrowerId: req.body.borrowerId || req.user.id,
      userId: req.body.borrowerId || req.user.id,
      agreedAt: new Date().toISOString(),
    });
    res.status(201).json({ success: true, data: { ...agreement.toObject(), id: agreement._id.toString(), agreementId: agreement._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/agreements/:id
router.put('/:id', protect, async (req, res) => {
  try {
    const agreement = await Agreement.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!agreement) return res.status(404).json({ success: false, message: 'Agreement not found.' });
    res.json({ success: true, data: { ...agreement.toObject(), id: agreement._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
