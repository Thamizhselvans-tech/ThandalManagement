import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import models
import User from './models/User.js';
import Admin from './models/Admin.js';
import Agreement from './models/Agreement.js';
import Fine from './models/Fine.js';
import Loan from './models/Loan.js';
import Notification from './models/Notification.js';
import Payment from './models/Payment.js';
import Report from './models/Report.js';
import Setting from './models/Setting.js';
import Transaction from './models/Transaction.js';

// Connect to MongoDB
mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✓ Connected to MongoDB');
  })
  .catch(err => {
    console.error('✗ MongoDB connection error:', err.message);
  });

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({ message: 'ThandalManagement Server', version: '1.0.0' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✓ Server running on port ${PORT}`);
});

