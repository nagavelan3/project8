'use strict';

require('dotenv').config();

const express = require('express');
const cors    = require('cors');

// ── Routes ───────────────────────────────────────────────────────────────────
const requestRoutes      = require('./src/routes/requestRoutes');
const approvalRoutes     = require('./src/routes/approvalRoutes');
const taskRoutes         = require('./src/routes/taskRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const weatherRoutes      = require('./src/routes/weatherRoutes');
const authRoutes         = require('./src/routes/authRoutes');

// ── Middleware ────────────────────────────────────────────────────────────────
const authMiddleware = require('./src/middleware/auth');
const errorHandler   = require('./src/middleware/errorHandler');

// ── Data ─────────────────────────────────────────────────────────────────────
const { db, getSlaStatus } = require('./src/data/mockDatabase');
const { seedDemoData }     = require('./src/data/demoData');

// ─── App Setup ────────────────────────────────────────────────────────────────
const app  = express();
const PORT = process.env.PORT || 5000;

// CORS — accept all development origins, methods, and custom headers (e.g. X-User-Role, X-User-Id)
app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-User-Id', 'X-User-Role', '*'],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Attach user to every request (reads X-User-Id header)
app.use(authMiddleware);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/requests',      requestRoutes);
app.use('/api/approvals',     approvalRoutes);
app.use('/api/tasks',         taskRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/weather',       weatherRoutes);

// /api/users
app.get('/api/users', (req, res, next) => {
  try {
    const safeUsers = db.users.map(({ password: _pw, ...u }) => u);
    res.json({ success: true, data: safeUsers, message: 'Users retrieved.' });
  } catch (err) {
    next(err);
  }
});

// ─── Stats endpoint ───────────────────────────────────────────────────────────
app.get('/api/stats', (req, res, next) => {
  try {
    const requests = db.requests;
    const stats = {
      total:           requests.length,
      pendingApproval: requests.filter(r => r.approvalStatus === 'PendingApproval').length,
      approved:        requests.filter(r => r.approvalStatus === 'Approved' && r.status === 'Open').length,
      rejected:        requests.filter(r => r.approvalStatus === 'Rejected').length,
      completed:       requests.filter(r => r.completionStatus === 'Completed').length,
      open:            requests.filter(r => r.status === 'Open').length,
      closed:          requests.filter(r => r.status === 'Closed').length,
      totalTasks:      db.tasks.length,
      pendingTasks:    db.tasks.filter(t => t.status === 'Pending').length,
      completedTasks:  db.tasks.filter(t => t.status === 'Completed').length,
      notifications:   db.notifications.length,
      unreadNotifications: db.notifications.filter(n => !n.read).length
    };
    res.json({ success: true, data: stats, message: 'Stats retrieved.' });
  } catch (err) {
    next(err);
  }
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ success: true, data: { status: 'ok', uptime: process.uptime() }, message: 'Server is healthy.' });
});

// ─── 404 handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found.`, data: null });
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Seed & Start ─────────────────────────────────────────────────────────────
seedDemoData();

app.listen(PORT, () => {
  console.log(`\n🚀  Travel Weather Backend running on http://localhost:${PORT}`);
  console.log(`    Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`    Weather src : ${process.env.OPENWEATHERMAP_API_KEY && process.env.OPENWEATHERMAP_API_KEY !== 'your_api_key_here' ? 'OpenWeatherMap API' : 'Mock data'}`);
});

module.exports = app;
