import express from 'express';
import Loan from '../models/Loan.js';
import Payment from '../models/Payment.js';
import Fine from '../models/Fine.js';
import DigitalSeat from '../models/DigitalSeat.js';
import User from '../models/User.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/reports/admin — Financial summary for logged-in admin
router.get('/admin', protect, adminOnly, async (req, res) => {
  try {
    const adminId = req.user.id;

    const [loans, payments, fines, seats, borrowers] = await Promise.all([
      Loan.find({ adminId }).lean(),
      Payment.find({ adminId }).lean(),
      Fine.find({ adminId }).lean(),
      DigitalSeat.find({ adminId }).lean(),
      User.find({ role: 'borrower', adminId }).select('-password').lean(),
    ]);

    const totalCapital = loans.reduce((acc, l) => acc + (l.amount || 0), 0);
    const totalReceivables = loans.reduce((acc, l) => acc + (l.totalAmount || 0), 0);
    const totalCollected = loans.reduce((acc, l) => acc + (l.paidAmount || 0), 0);
    const outstandingAmount = loans.reduce((acc, l) => acc + (l.remainingBalance || 0), 0);
    const totalInterestExpected = totalReceivables - totalCapital;
    const totalFinesCollected = fines.filter((f) => f.status === 'paid').reduce((acc, f) => acc + (f.amount || f.fineAmount || 0), 0);
    const totalFinesActive = fines.filter((f) => f.status === 'active').reduce((acc, f) => acc + (f.amount || f.fineAmount || 0), 0);

    const activeLoans = loans.filter((l) => l.status === 'active').length;
    const settledLoans = loans.filter((l) => l.status === 'completed' || l.loanStatus === 'settled').length;
    const verifiedPayments = payments.filter((p) => p.status === 'paid' || p.paymentStatus === 'verified').length;
    const pendingPayments = payments.filter((p) => p.paymentStatus === 'pending').length;

    res.json({
      success: true,
      data: {
        adminId,
        summary: {
          totalCapital,
          totalReceivables,
          totalCollected,
          outstandingAmount,
          totalInterestExpected,
          totalFinesCollected,
          totalFinesActive,
          netProfit: totalCollected - totalCapital,
        },
        counts: {
          totalBorrowers: borrowers.length,
          activeLoans,
          settledLoans,
          totalLoans: loans.length,
          verifiedPayments,
          pendingPayments,
          totalPayments: payments.length,
          totalFines: fines.length,
          totalSeats: seats.length,
        },
        loans,
        payments,
        fines,
        seats,
        borrowers: borrowers.map((b) => ({ ...b, id: b._id.toString() })),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
