'use strict';

const { Router } = require('express');
const { db } = require('../data/mockDatabase');

const router = Router();

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.', data: null });
    }

    const user = db.users.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.', data: null });
    }

    // Return user object without the password
    const { password: _pw, ...safeUser } = user;
    res.json({ success: true, data: safeUser, message: 'Login successful.' });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/users ───────────────────────────────────────────────────────────
router.get('/users', (req, res, next) => {
  try {
    const safeUsers = db.users.map(({ password: _pw, ...u }) => u);
    res.json({ success: true, data: safeUsers, message: 'Users retrieved.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
