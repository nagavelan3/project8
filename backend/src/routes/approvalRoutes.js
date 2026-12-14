'use strict';

const { Router } = require('express');
const { db, getSlaStatus } = require('../data/mockDatabase');

const router = Router();

// ─── GET /api/approvals/pending ───────────────────────────────────────────────
router.get('/pending', (req, res, next) => {
  try {
    const pending = db.requests
      .filter(r => r.approvalStatus === 'PendingApproval')
      .map(r => ({ ...r, slaStatus: getSlaStatus(r.id) }));

    res.json({
      success: true,
      data: pending,
      message: `${pending.length} request(s) pending approval.`
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
