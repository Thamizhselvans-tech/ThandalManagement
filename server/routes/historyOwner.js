import express from 'express';
import jwt from 'jsonwebtoken';
import HistoryOwner from '../models/HistoryOwner.js';
import User from '../models/User.js';
import Loan from '../models/Loan.js';
import Payment from '../models/Payment.js';
import Fine from '../models/Fine.js';
import DigitalSeat from '../models/DigitalSeat.js';
import LoginHistory from '../models/LoginHistory.js';
import { protect, historyOwnerOnly } from '../middleware/auth.js';

const router = express.Router();

const generateToken = (owner) =>
  jwt.sign({ id: owner._id.toString(), role: 'history_owner', username: owner.username }, process.env.JWT_SECRET, { expiresIn: '1d' });

// POST /api/history-owner/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ success: false, message: 'Username and password required.' });

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername !== 'thamizhprabha_0911' && cleanUsername !== 'thamizhprabha') {
      return res.status(401).json({ success: false, message: 'Invalid History Owner credentials.' });
    }

    // Auto-create on first use
    let owner = await HistoryOwner.findOne({ username: 'Thamizhprabha_0911' }).select('+password');
    if (!owner) {
      owner = await HistoryOwner.create({ username: 'Thamizhprabha_0911', password: 'tp@456', isInitialPassword: true });
      owner = await HistoryOwner.findById(owner._id).select('+password');
    }

    const isMatch = await owner.matchPassword(password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Incorrect History Owner password.' });

    const token = generateToken(owner);
    res.json({
      success: true,
      message: 'History Owner authenticated.',
      token,
      requiresPasswordChange: owner.isInitialPassword,
      user: { id: owner._id.toString(), uid: owner._id.toString(), username: owner.username, role: 'history_owner', isInitialPassword: owner.isInitialPassword },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/history-owner/change-password
router.put('/change-password', protect, historyOwnerOnly, async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 4) return res.status(400).json({ success: false, message: 'Password too short.' });
    const owner = await HistoryOwner.findOne({ username: 'Thamizhprabha_0911' }).select('+password');
    if (!owner) return res.status(404).json({ success: false, message: 'History Owner not found.' });
    owner.password = newPassword;
    owner.isInitialPassword = false;
    await owner.save();
    res.json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/history-owner/audit — full cross-admin read-only data
router.get('/audit', protect, historyOwnerOnly, async (req, res) => {
  try {
    const [admins, borrowers, loans, payments, fines, seats, loginLogs] = await Promise.all([
      User.find({ role: 'admin' }).select('-password').lean(),
      User.find({ role: 'borrower' }).select('-password').lean(),
      Loan.find().lean(),
      Payment.find().lean(),
      Fine.find().lean(),
      DigitalSeat.find().lean(),
      LoginHistory.find().sort({ createdAt: -1 }).limit(500).lean(),
    ]);
    res.json({ success: true, data: { admins, borrowers, loans, payments, fines, seats, loginLogs } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
