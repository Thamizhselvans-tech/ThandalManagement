import express from 'express';
import DigitalSeat from '../models/DigitalSeat.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/seats — Borrower sees own, Admin sees their admin's seats
router.get('/', protect, async (req, res) => {
  try {
    let seats;
    if (req.user.role === 'admin') {
      seats = await DigitalSeat.find({ adminId: req.user.id }).lean();
    } else {
      seats = await DigitalSeat.find({ borrowerId: req.user.id }).lean();
    }
    const result = seats.map((s) => ({ ...s, id: s._id.toString(), seatId: s._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/seats/loan/:loanId
router.get('/loan/:loanId', protect, async (req, res) => {
  try {
    const seats = await DigitalSeat.find({ loanId: req.params.loanId }).lean();
    const result = seats.map((s) => ({ ...s, id: s._id.toString(), seatId: s._id.toString() }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
