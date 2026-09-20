import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
dotenv.config(); // Must be called FIRST before importing db.js

import connectDB from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';

// Routes
import authRoutes from './routes/auth.js';
import historyOwnerRoutes from './routes/historyOwner.js';
import userRoutes from './routes/users.js';
import loanRoutes from './routes/loans.js';
import paymentRoutes from './routes/payments.js';
import fineRoutes from './routes/fines.js';
import seatRoutes from './routes/seats.js';
import agreementRoutes from './routes/agreements.js';
import paymentSettingsRoutes from './routes/paymentSettings.js';
import notificationRoutes from './routes/notifications.js';
import reportRoutes from './routes/reports.js';
import uploadRoutes from './routes/uploads.js';

connectDB();

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] }));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, process.env.UPLOADS_DIR || 'uploads')));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', message: '🪙 THANDAL APP Server Running', time: new Date().toISOString() }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/history-owner', historyOwnerRoutes);
app.use('/api/users', userRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/fines', fineRoutes);
app.use('/api/seats', seatRoutes);
app.use('/api/agreements', agreementRoutes);
app.use('/api/payment-settings', paymentSettingsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/uploads', uploadRoutes);

// 404 handler
app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` }));

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 THANDAL APP Server running on port ${PORT}`));

export default app;
