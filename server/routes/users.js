import express from 'express';
import User from '../models/User.js';
import Loan from '../models/Loan.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/users — Admin: get their borrowers. Borrower: get own profile.
router.get('/', protect, async (req, res) => {
  try {
    let users;
    if (req.user.role === 'admin') {
      users = await User.find({ role: 'borrower', adminId: req.user.id }).select('-password').lean();
    } else {
      users = [await User.findById(req.user.id).select('-password').lean()];
    }
    const result = users.map((u) => ({ ...u, id: u._id.toString(), uid: u._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/all — Admin: get all borrowers (for borrower selector in loan creation)
router.get('/all', protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find({ role: 'borrower', adminId: req.user.id }).select('-password').lean();
    const result = users.map((u) => ({ ...u, id: u._id.toString(), uid: u._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/users/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: { ...user, id: user._id.toString(), uid: user._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/users/:id — update user (admin updates their borrowers)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const { password, role, ...updates } = req.body; // prevent role/password change via this route
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: { ...user.toObject(), id: user._id.toString(), uid: user._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/users/:id/deactivate
router.patch('/:id/deactivate', protect, adminOnly, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: false, status: 'inactive', accountStatus: 'inactive' },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, message: 'User deactivated.', data: { ...user.toObject(), id: user._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH /api/users/:id/activate
router.patch('/:id/activate', protect, adminOnly, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: true, status: 'active', accountStatus: 'active' },
      { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, message: 'User activated.', data: { ...user.toObject(), id: user._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
