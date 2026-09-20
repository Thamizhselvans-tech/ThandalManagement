import express from 'express';
import Payment from '../models/Payment.js';
import Loan from '../models/Loan.js';
import DigitalSeat from '../models/DigitalSeat.js';
import Notification from '../models/Notification.js';
import PaymentSettings from '../models/PaymentSettings.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/payments
router.get('/', protect, async (req, res) => {
  try {
    let payments;
    if (req.user.role === 'admin') {
      payments = await Payment.find({ adminId: req.user.id }).lean();
    } else {
      payments = await Payment.find({ borrowerId: req.user.id }).lean();
    }
    const result = payments.map((p) => ({ ...p, id: p._id.toString(), paymentId: p._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/payments — Borrower submits payment
router.post('/', protect, async (req, res) => {
  try {
    const payment = await Payment.create({
      ...req.body,
      borrowerId: req.body.borrowerId || req.user.id,
      userId: req.body.borrowerId || req.user.id,
      status: 'pending',
      paymentStatus: 'pending',
      paymentMode: req.body.paymentMode || req.body.paymentMethod || 'UPI',
      paymentMethod: req.body.paymentMode || req.body.paymentMethod || 'UPI',
      createdAt: new Date().toISOString(),
    });

    await Notification.create({
      adminId: payment.adminId,
      borrowerId: payment.borrowerId,
      userId: payment.borrowerId,
      title: '💳 Payment Submitted for Verification',
      message: `Payment of ₹${payment.amount?.toLocaleString('en-IN')} via ${payment.paymentMode} is submitted. Please verify.`,
      type: 'payment_submitted',
      date: new Date().toISOString().split('T')[0],
      read: false,
    });

    res.status(201).json({ success: true, data: { ...payment.toObject(), id: payment._id.toString(), paymentId: payment._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/payments/:id/verify — Admin verifies payment → generates Digital Seat
router.post('/:id/verify', protect, adminOnly, async (req, res) => {
  try {
    const payment = await Payment.findOne({ _id: req.params.id, adminId: req.user.id });
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found.' });

    const adminId = req.user.id;
    const verifiedDate = new Date().toISOString().split('T')[0];

    // Fetch admin signature
    const settings = await PaymentSettings.findOne({ adminId });
    const adminSignature = settings?.adminSignature || `${req.user.username} Official Signature`;
    const adminSignatureUrl = settings?.adminSignatureUrl || '';

    // Mark payment verified
    payment.status = 'paid';
    payment.paymentStatus = 'verified';
    payment.paymentDate = verifiedDate;
    payment.verifiedAt = new Date().toISOString();
    payment.verifiedByAdminId = adminId;
    payment.updatedAt = new Date().toISOString();
    await payment.save();

    // Update loan balance
    if (payment.loanId) {
      const loan = await Loan.findById(payment.loanId);
      if (loan) {
        const newPaid = (loan.paidAmount || 0) + payment.amount;
        const newRemaining = Math.max(0, (loan.remainingBalance || loan.totalAmount) - payment.amount);
        loan.paidAmount = newPaid;
        loan.remainingBalance = newRemaining;
        if (newRemaining === 0) { loan.status = 'completed'; loan.loanStatus = 'settled'; }
        loan.updatedAt = new Date().toISOString();
        await loan.save();
      }
    }

    // Calculate per-admin serial number
    const seatCount = await DigitalSeat.countDocuments({ adminId });
    const serialCount = seatCount + 1;
    const formattedSerial = String(serialCount).padStart(3, '0');
    const seatNumber = `SEAT-${formattedSerial}`;
    const receiptNumber = `RCP-${Date.now().toString().slice(-6)}`;

    // Generate Digital Seat
    const seat = await DigitalSeat.create({
      adminId,
      borrowerId: payment.borrowerId || payment.userId,
      userId: payment.borrowerId || payment.userId,
      loanId: payment.loanId,
      paymentId: payment._id.toString(),
      serialNumber: formattedSerial,
      seatNumber,
      receiptNumber,
      borrowerName: payment.customerName || payment.borrowerUsername || 'Borrower',
      customerName: payment.customerName || payment.borrowerUsername || 'Borrower',
      borrowerUsername: payment.customerName || payment.borrowerUsername || 'Borrower',
      amount: payment.amount,
      date: verifiedDate,
      paymentMethod: payment.paymentMode || payment.paymentMethod || 'UPI',
      paymentMode: payment.paymentMode || payment.paymentMethod || 'UPI',
      transactionId: payment.transactionId || '',
      verificationStatus: 'verified',
      status: 'verified',
      adminSignature,
      adminSignatureUrl,
      verifiedBy: adminId,
      verifiedAt: new Date().toISOString(),
    });

    await Notification.create({
      adminId,
      borrowerId: payment.borrowerId,
      userId: payment.borrowerId,
      title: '🎉 Payment Verified & Thandal Seat Generated',
      message: `Your payment of ₹${payment.amount?.toLocaleString('en-IN')} is verified. Thandal Seat #${formattedSerial} is ready.`,
      type: 'payment_approved',
      date: verifiedDate,
      read: false,
    });

    res.json({ success: true, data: { payment: { ...payment.toObject(), id: payment._id.toString() }, seat: { ...seat.toObject(), id: seat._id.toString() } } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/payments/:id/reject
router.post('/:id/reject', protect, adminOnly, async (req, res) => {
  try {
    const { reason } = req.body;
    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.id, adminId: req.user.id },
      { status: 'late', paymentStatus: 'rejected', rejectionReason: reason || 'Payment could not be verified.', updatedAt: new Date().toISOString() },
      { new: true }
    );
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found.' });

    await Notification.create({
      adminId: req.user.id,
      borrowerId: payment.borrowerId,
      userId: payment.borrowerId,
      title: '⚠️ Payment Rejected by Admin',
      message: `Your payment of ₹${payment.amount?.toLocaleString('en-IN')} was rejected: ${reason || 'Please verify details and re-submit.'}`,
      type: 'payment_rejected',
      date: new Date().toISOString().split('T')[0],
      read: false,
    });

    res.json({ success: true, data: { ...payment.toObject(), id: payment._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
