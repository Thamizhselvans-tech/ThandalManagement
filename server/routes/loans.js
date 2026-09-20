import express from 'express';
import Loan from '../models/Loan.js';
import Notification from '../models/Notification.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/loans — Admin: their loans. Borrower: their loans.
router.get('/', protect, async (req, res) => {
  try {
    let loans;
    if (req.user.role === 'admin') {
      loans = await Loan.find({ adminId: req.user.id }).lean();
    } else {
      loans = await Loan.find({ borrowerId: req.user.id }).lean();
    }
    const result = loans.map((l) => ({ ...l, id: l._id.toString(), loanId: l._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/loans — Admin creates a loan
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const adminId = req.user.id;
    const loanData = {
      ...req.body,
      adminId,
      createdByAdminId: adminId,
      paidAmount: 0,
      remainingBalance: req.body.totalAmount || req.body.amount || 0,
      status: 'active',
      loanStatus: 'active',
      loanAmount: req.body.amount || 0,
      monthlyAmount: req.body.monthlyPayment || 0,
      loanDuration: req.body.durationMonths || 1,
      interestType: req.body.interestModel || '30_per_1000',
      interestRate: req.body.customInterestRate || 0,
    };
    const loan = await Loan.create(loanData);

    // Notify borrower
    if (loan.borrowerId) {
      await Notification.create({
        adminId,
        borrowerId: loan.borrowerId,
        userId: loan.borrowerId,
        title: '🎉 New Loan Assigned',
        message: `Admin has assigned a loan of ₹${loan.amount?.toLocaleString('en-IN')} with EMI ₹${loan.monthlyPayment?.toLocaleString('en-IN')}/month.`,
        type: 'loan_assigned',
        date: new Date().toISOString().split('T')[0],
        read: false,
      });
    }

    res.status(201).json({ success: true, data: { ...loan.toObject(), id: loan._id.toString(), loanId: loan._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/loans/:id — Update a loan
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const loan = await Loan.findOneAndUpdate(
      { _id: req.params.id, adminId: req.user.id },
      { ...req.body, updatedAt: new Date().toISOString() },
      { new: true }
    );
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found or not authorized.' });
    res.json({ success: true, data: { ...loan.toObject(), id: loan._id.toString(), loanId: loan._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/loans/:id
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const loan = await Loan.findOneAndDelete({ _id: req.params.id, adminId: req.user.id });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found.' });
    res.json({ success: true, message: 'Loan deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/loans/:id/settle
router.post('/:id/settle', protect, adminOnly, async (req, res) => {
  try {
    const loan = await Loan.findOneAndUpdate(
      { _id: req.params.id, adminId: req.user.id },
      { status: 'completed', loanStatus: 'settled', remainingBalance: 0, settledAt: new Date().toISOString() },
      { new: true }
    );
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found.' });

    if (loan.borrowerId) {
      await Notification.create({
        adminId: req.user.id,
        borrowerId: loan.borrowerId,
        userId: loan.borrowerId,
        title: '✅ Loan Settled & Completed',
        message: `Congratulations! Your loan of ₹${loan.amount?.toLocaleString('en-IN')} has been officially settled.`,
        type: 'loan_completion',
        date: new Date().toISOString().split('T')[0],
        read: false,
      });
    }
    res.json({ success: true, data: { ...loan.toObject(), id: loan._id.toString() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
