'use strict';

const { Router } = require('express');
const { db, updateById } = require('../data/mockDatabase');
const { checkTaskCompletion } = require('../services/workflowService');

const router = Router();

// ─── GET /api/tasks ───────────────────────────────────────────────────────────
router.get('/', (req, res, next) => {
  try {
    const { requestId, status } = req.query;
    let tasks = [...db.tasks];

    if (requestId) {
      tasks = tasks.filter(t => t.requestId === requestId);
    }
    if (status) {
      tasks = tasks.filter(t => t.status.toLowerCase() === status.toLowerCase());
    }

    res.json({ success: true, data: tasks, message: 'Tasks retrieved.' });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/tasks/:id/complete ──────────────────────────────────────────────
router.put('/:id/complete', (req, res, next) => {
  try {
    const task = db.tasks.find(t => t.id === req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.', data: null });
    }
    if (task.status === 'Completed') {
      return res.status(400).json({ success: false, message: 'Task is already completed.', data: null });
    }

    const { completedBy } = req.body;
    const actorId = completedBy || (req.user && req.user.id) || 'user3';
    const actor = db.users.find(u => u.id === actorId) || { id: actorId, name: 'Support Agent' };

    updateById(db.tasks, task.id, {
      status: 'Completed',
      completedAt: new Date().toISOString(),
      completedBy: { id: actor.id, name: actor.name }
    });

    // Auto-close the parent request if all tasks are done
    checkTaskCompletion(task.requestId);

    const updated = db.tasks.find(t => t.id === task.id);
    res.json({ success: true, data: updated, message: 'Task marked as completed.' });
  } catch (err) {
    next(err);
  }
});

// ─── PUT /api/tasks/:id  (generic update) ────────────────────────────────────
router.put('/:id', (req, res, next) => {
  try {
    const task = db.tasks.find(t => t.id === req.params.id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.', data: null });
    }

    updateById(db.tasks, task.id, req.body);
    const updated = db.tasks.find(t => t.id === task.id);
    res.json({ success: true, data: updated, message: 'Task updated.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
