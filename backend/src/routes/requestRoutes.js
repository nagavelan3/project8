'use strict';

const { Router } = require('express');
const { v4: uuidv4 } = require('uuid');
const { db, getSlaStatus, updateById } = require('../data/mockDatabase');
const { createTravelRequest } = require('../models/TravelRequest');
const { processNewRequest, approveRequest, rejectRequest } = require('../services/workflowService');

const router = Router();

// ─── POST /api/requests ───────────────────────────────────────────────────────
router.post('/', async (req, res, next) => {
  try {
    const {
      destinationCity, travelDate, tripType, budgetRange,
      specialNeeds, notes, requesterId
    } = req.body;

    // Resolve requester
    const userId = requesterId || (req.user && req.user.id) || 'user1';
    const requester = db.users.find(u => u.id === userId) || db.users[0];

    // Generate next request number
    const reqCount = db.requests.length + 1;
    const requestNumber = `REQ-${String(reqCount).padStart(3, '0')}`;

    const newRequest = createTravelRequest({
      id: uuidv4(),
      requestNumber,
      requester: { id: requester.id, name: requester.name, email: requester.email, role: requester.role },
      destinationCity,
      travelDate,
      tripType,
      budgetRange,
      specialNeeds: specialNeeds || '',
      notes: notes || '',
      approvalStatus: 'None',
      status: 'Open',
      completionStatus: 'InProgress',
      comments: [],
      createdDate: new Date().toISOString(),
      updatedDate: new Date().toISOString()
    });

    db.requests.push(newRequest);

    // Run the workflow (async — weather fetch + recommendation happen inside exactly ONCE)
    await processNewRequest(newRequest);

    // Return the latest version
    const saved = db.requests.find(r => r.id === newRequest.id);

    res.status(201).json({
      success: true,
      message: 'Travel request created successfully.',
      data: { ...saved, slaStatus: getSlaStatus(saved.id) }
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/requests ────────────────────────────────────────────────────────
router.get('/', (req, res, next) => {
  try {
    const { status, search, tripType, budget, approvalStatus } = req.query;
    let results = [...db.requests];

    if (status) {
      results = results.filter(r => r.status.toLowerCase() === status.toLowerCase());
    }
    if (approvalStatus) {
      results = results.filter(r => r.approvalStatus.toLowerCase() === approvalStatus.toLowerCase());
    }
    if (tripType) {
      results = results.filter(r => r.tripType.toLowerCase() === tripType.toLowerCase());
    }
    if (budget) {
      results = results.filter(r => r.budgetRange.toLowerCase() === budget.toLowerCase());
    }
    if (search) {
      const q = search.toLowerCase();
      results = results.filter(r =>
        r.destinationCity.toLowerCase().includes(q) ||
        r.requestNumber.toLowerCase().includes(q) ||
        (r.requester?.name && r.requester.name.toLowerCase().includes(q))
      );
    }

    // Attach live SLA status
    results = results.map(r => ({ ...r, slaStatus: getSlaStatus(r.id) }));

    res.json({ success: true, data: results, message: 'Requests retrieved.' });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/requests/:id ────────────────────────────────────────────────────
router.get('/:id', (req, res, next) => {
  try {
    const request = db.requests.find(r => r.id === req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.', data: null });
    }

    const tasks = db.tasks.filter(t => t.requestId === request.id);
    const notifications = db.notifications.filter(n => n.requestId === request.id);

    res.json({
      success: true,
      data: {
        ...request,
        slaStatus: getSlaStatus(request.id),
        tasks,
        notifications
      },
      message: 'Request retrieved.'
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/requests/:id/comments ──────────────────────────────────────────
router.post('/:id/comments', (req, res, next) => {
  try {
    const request = db.requests.find(r => r.id === req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.', data: null });
    }

    const { text, author, role } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Comment text is required.', data: null });
    }

    const currentComments = request.comments || [];
    const newComment = {
      id: uuidv4(),
      author: author || req.user?.name || 'User',
      role: role || req.user?.role || 'Staff',
      text: text.trim(),
      type: 'user',
      createdAt: new Date().toISOString()
    };

    updateById(db.requests, request.id, {
      comments: [...currentComments, newComment]
    });

    res.status(201).json({
      success: true,
      data: newComment,
      message: 'Comment added successfully.'
    });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/requests/:id/approve ───────────────────────────────────────────
router.put('/:id/approve', (req, res, next) => {
  try {
    const { approverId, comment } = req.body;
    const request = db.requests.find(r => r.id === req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.', data: null });
    }
    if (request.approvalStatus !== 'PendingApproval') {
      return res.status(400).json({ success: false, message: 'Request is not pending approval.', data: null });
    }

    const updated = approveRequest(req.params.id, approverId, comment);
    res.json({ success: true, data: { ...updated, slaStatus: getSlaStatus(updated.id) }, message: 'Request approved.' });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/requests/:id/reject ────────────────────────────────────────────
router.put('/:id/reject', (req, res, next) => {
  try {
    const { approverId, comment } = req.body;
    const request = db.requests.find(r => r.id === req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.', data: null });
    }
    if (request.approvalStatus !== 'PendingApproval') {
      return res.status(400).json({ success: false, message: 'Request is not pending approval.', data: null });
    }

    const updated = rejectRequest(req.params.id, approverId, comment);
    res.json({ success: true, data: updated, message: 'Request rejected.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
