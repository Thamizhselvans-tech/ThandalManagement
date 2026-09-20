import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import PaymentSettings from '../models/PaymentSettings.js';
import LoginHistory from '../models/LoginHistory.js';

const router = express.Router();

// Helper: generate JWT
const generateToken = (user) =>
  jwt.sign(
    { id: user._id.toString(), role: user.role, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );

// Helper: record login event asynchronously in background so response is instant
const recordLogin = (data) => {
  setImmediate(async () => {
    try { await LoginHistory.create(data); } catch (e) { /* non-fatal */ }
  });
};

// POST /api/auth/register/admin
router.post('/register/admin', async (req, res) => {
  try {
    const { username, email, phone, password, businessName, language } = req.body;
    if (!username || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone }] });
    if (existing) return res.status(400).json({ success: false, message: 'Email or phone already registered.' });

    const admin = await User.create({
      username: username.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password,
      role: 'admin',
      businessName: businessName || `${username.trim()} Microfinance`,
      language: language || 'English',
      hasAcceptedTerms: true,
      agreementStatus: 'accepted',
      isActive: true,
      status: 'active',
      accountStatus: 'active',
    });

    // Initialize default payment settings for this admin
    await PaymentSettings.findOneAndUpdate(
      { adminId: admin._id.toString() },
      {
        adminId: admin._id.toString(),
        upiId: `${username.toLowerCase().replace(/[^a-z0-9]/g, '')}@upi`,
        adminUpiId: `${username.toLowerCase().replace(/[^a-z0-9]/g, '')}@upi`,
        adminUpiName: username.trim(),
        qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(username.toLowerCase().replace(/[^a-z0-9]/g, '') + '@upi')}&pn=${encodeURIComponent(username)}&cu=INR`,
        adminQrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=${encodeURIComponent(username.toLowerCase().replace(/[^a-z0-9]/g, '') + '@upi')}&pn=${encodeURIComponent(username)}&cu=INR`,
        adminSignature: `${username.trim()} Official Signature`,
        adminSignatureUrl: '',
      },
      { upsert: true, new: true }
    );

    const token = generateToken(admin);
    await recordLogin({ userId: admin._id.toString(), username: admin.username, email: admin.email, phone: admin.phone, role: 'admin', status: 'success' });

    res.status(201).json({
      success: true,
      message: 'Admin registered successfully!',
      token,
      user: { id: admin._id.toString(), uid: admin._id.toString(), username: admin.username, email: admin.email, phone: admin.phone, role: 'admin', businessName: admin.businessName, status: admin.status, isActive: admin.isActive, hasAcceptedTerms: admin.hasAcceptedTerms },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/register/borrower
router.post('/register/borrower', async (req, res) => {
  try {
    const { username, email, phone, password, adminId, language } = req.body;
    if (!username || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const existing = await User.findOne({ $or: [{ email: email.toLowerCase() }, { phone }] });
    if (existing) return res.status(400).json({ success: false, message: 'Email or phone already registered.' });

    const borrower = await User.create({
      username: username.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      password,
      role: 'borrower',
      adminId: adminId || '',
      language: language || 'English',
      isActive: true,
      status: 'active',
      accountStatus: 'active',
    });

    const token = generateToken(borrower);
    await recordLogin({ userId: borrower._id.toString(), username: borrower.username, email: borrower.email, phone: borrower.phone, role: 'borrower', status: 'success' });

    res.status(201).json({
      success: true,
      message: 'Borrower registered successfully!',
      token,
      user: { id: borrower._id.toString(), uid: borrower._id.toString(), username: borrower.username, email: borrower.email, phone: borrower.phone, role: 'borrower', adminId: borrower.adminId, status: borrower.status, isActive: borrower.isActive, hasAcceptedTerms: borrower.hasAcceptedTerms },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login/admin
router.post('/login/admin', async (req, res) => {
  try {
    const { identifier, password } = req.body; // identifier = email or phone
    if (!identifier || !password) return res.status(400).json({ success: false, message: 'Credentials required.' });

    const admin = await User.findOne({
      role: 'admin',
      $or: [{ email: identifier.toLowerCase().trim() }, { phone: identifier.trim() }, { username: identifier.trim() }],
    }).select('+password');

    if (!admin) {
      await recordLogin({ username: identifier, role: 'admin', status: 'failed', failureReason: 'Admin not found' });
      return res.status(401).json({ success: false, message: 'Invalid Admin credentials.' });
    }
    if (!admin.isActive || admin.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Account is deactivated.' });
    }
    const isMatch = await admin.matchPassword(password);
    if (!isMatch) {
      await recordLogin({ userId: admin._id.toString(), username: admin.username, role: 'admin', status: 'failed', failureReason: 'Wrong password' });
      return res.status(401).json({ success: false, message: 'Incorrect password.' });
    }

    const token = generateToken(admin);
    await recordLogin({ userId: admin._id.toString(), username: admin.username, email: admin.email, phone: admin.phone, role: 'admin', status: 'success' });

    res.json({
      success: true,
      message: 'Admin login successful!',
      token,
      user: { id: admin._id.toString(), uid: admin._id.toString(), username: admin.username, email: admin.email, phone: admin.phone, role: 'admin', businessName: admin.businessName, status: admin.status, isActive: admin.isActive, hasAcceptedTerms: admin.hasAcceptedTerms, language: admin.language },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login/borrower
router.post('/login/borrower', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) return res.status(400).json({ success: false, message: 'Credentials required.' });

    const borrower = await User.findOne({
      role: 'borrower',
      $or: [{ email: identifier.toLowerCase().trim() }, { phone: identifier.trim() }, { username: identifier.trim() }],
    }).select('+password');

    if (!borrower) {
      await recordLogin({ username: identifier, role: 'borrower', status: 'failed', failureReason: 'Borrower not found' });
      return res.status(401).json({ success: false, message: 'Invalid Borrower credentials.' });
    }
    if (!borrower.isActive || borrower.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Account is deactivated by Admin.' });
    }
    const isMatch = await borrower.matchPassword(password);
    if (!isMatch) {
      await recordLogin({ userId: borrower._id.toString(), username: borrower.username, role: 'borrower', status: 'failed', failureReason: 'Wrong password' });
      return res.status(401).json({ success: false, message: 'Incorrect password.' });
    }

    const token = generateToken(borrower);
    await recordLogin({ userId: borrower._id.toString(), username: borrower.username, email: borrower.email, phone: borrower.phone, role: 'borrower', status: 'success' });

    res.json({
      success: true,
      message: 'Borrower login successful!',
      token,
      user: { id: borrower._id.toString(), uid: borrower._id.toString(), username: borrower.username, email: borrower.email, phone: borrower.phone, role: 'borrower', adminId: borrower.adminId, status: borrower.status, isActive: borrower.isActive, hasAcceptedTerms: borrower.hasAcceptedTerms, language: borrower.language },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/auth/change-password
import { protect } from '../middleware/auth.js';
router.put('/change-password', protect, async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 4) return res.status(400).json({ success: false, message: 'Password too short.' });
    const user = await User.findById(req.user.id).select('+password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
