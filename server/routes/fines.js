import express from 'express';
import Fine from '../models/Fine.js';
import Loan from '../models/Loan.js';
import Notification from '../models/Notification.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/fines
router.get('/', protect, async (req, res) => {
  try {
    let fines;
    if (req.user.role === 'admin') {
      fines = await Fine.find({ adminId: req.user.id }).lean();
    } else {
      fines = await Fine.find({ borrowerId: req.user.id }).lean();
    }
    const result = fines.map((f) => ({ ...f, id: f._id.toString(), fineId: f._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/fines — Admin creates a fine
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const fine = await Fine.create({
      ...req.body,
      adminId: req.user.id,
      fineAmount: req.body.amount || req.body.fineAmount || 0,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
    });

    // Add fine to loan balance
    if (fine.loanId) {
      await Loan.findByIdAndUpdate(fine.loanId, { $inc: { fineAmount: fine.amount } });
    }

    if (fine.borrowerId) {
      await Notification.create({
        adminId: req.user.id,
        borrowerId: fine.borrowerId,
        userId: fine.borrowerId,
        title: '⚠️ Late Fine Added',
        message: `A late fine of ₹${fine.amount} was added: ${fine.reason || 'Overdue payment'}.`,
        type: 'fine_reminder',
        date: new Date().toISOString().split('T')[0],
        read: false,
      });
    }

    res.status(201).json({ success: true, data: { ...fine.toObject(), id: fine._id.toString(), fineId: fine._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/fines/:id/waive
router.post('/:id/waive', protect, adminOnly, async (req, res) => {
  try {
    const fine = await Fine.findOneAndUpdate(
      { _id: req.params.id, adminId: req.user.id },
      { status: 'waived', updatedAt: new Date().toISOString() },
      { new: true }
    );
    if (!fine) return res.status(404).json({ success: false, message: 'Fine not found.' });

    // Reduce fine from loan balance
    if (fine.loanId) {
      await Loan.findByIdAndUpdate(fine.loanId, { $inc: { fineAmount: -fine.amount } });
    }

    res.json({ success: true, data: { ...fine.toObject(), id: fine._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/fines/:id
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    await Fine.findOneAndDelete({ _id: req.params.id, adminId: req.user.id });
    res.json({ success: true, message: 'Fine deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
