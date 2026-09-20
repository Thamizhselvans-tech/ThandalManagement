import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import HistoryOwner from '../models/HistoryOwner.js';

// Protect routes — verifies JWT token
export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ success: false, message: 'Not authorized, no token.' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role === 'history_owner') {
      req.user = { id: decoded.id, role: 'history_owner', username: decoded.username };
    } else {
      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) return res.status(401).json({ success: false, message: 'User not found.' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token invalid or expired.' });
  }
};

// Admin only
export const adminOnly = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied. Admins only.' });
  }
  next();
};

// Borrower only
export const borrowerOnly = (req, res, next) => {
  if (req.user?.role !== 'borrower') {
    return res.status(403).json({ success: false, message: 'Access denied. Borrowers only.' });
  }
  next();
};

// History Owner only
export const historyOwnerOnly = (req, res, next) => {
  if (req.user?.role !== 'history_owner') {
    return res.status(403).json({ success: false, message: 'Access denied. History Owner only.' });
  }
  next();
};
