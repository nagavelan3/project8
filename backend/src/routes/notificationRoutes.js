'use strict';

const { Router } = require('express');
const { db, updateById } = require('../data/mockDatabase');

const router = Router();

// ─── GET /api/notifications ───────────────────────────────────────────────────
router.get('/', (req, res, next) => {
  try {
    const { requestId, read } = req.query;
    let notifications = [...db.notifications];

    if (requestId) {
      notifications = notifications.filter(n => n.requestId === requestId);
    }
    if (read !== undefined) {
      const isRead = read === 'true';
      notifications = notifications.filter(n => n.read === isRead);
    }

    // Sort descending by sentAt
    notifications.sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));

    res.json({ success: true, data: notifications, message: 'Notifications retrieved.' });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/notifications/:id/read ─────────────────────────────────────────
router.put('/:id/read', (req, res, next) => {
  try {
    const notification = db.notifications.find(n => n.id === req.params.id);
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.', data: null });
    }
    updateById(db.notifications, notification.id, { read: true });
    const updated = db.notifications.find(n => n.id === notification.id);
    res.json({ success: true, data: updated, message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
