'use strict';

/**
 * In-memory mock database
 * All data is stored in module-level arrays/objects so it persists across requests
 * during the server's lifetime.
 */

const db = {
  requests: [],
  tasks: [],
  notifications: [],
  users: [],
  slaTimers: {}
};

// ─── SLA Timer Helpers ───────────────────────────────────────────────────────

/**
 * Start a new SLA timer for a request.
 */
function startSla(requestId) {
  db.slaTimers[requestId] = {
    startTime: Date.now(),
    pausedAt: null,
    pausedDuration: 0,
    isPaused: false,
    completedAt: null
  };
}

/**
 * Pause the SLA timer (e.g., awaiting manager approval).
 */
function pauseSla(requestId) {
  const timer = db.slaTimers[requestId];
  if (!timer || timer.isPaused || timer.completedAt) return;
  timer.isPaused = true;
  timer.pausedAt = Date.now();
}

/**
 * Resume the SLA timer after it was paused.
 */
function resumeSla(requestId) {
  const timer = db.slaTimers[requestId];
  if (!timer || !timer.isPaused || timer.completedAt) return;
  if (timer.pausedAt) {
    timer.pausedDuration += Date.now() - timer.pausedAt;
  }
  timer.pausedAt = null;
  timer.isPaused = false;
}

/**
 * Stop/freeze the SLA timer when the request is closed/completed or rejected.
 */
function stopSla(requestId) {
  const timer = db.slaTimers[requestId];
  if (!timer) return;
  if (!timer.completedAt) {
    timer.completedAt = Date.now();
  }
  if (timer.isPaused && timer.pausedAt) {
    timer.pausedDuration += timer.completedAt - timer.pausedAt;
    timer.pausedAt = null;
  }
  timer.isPaused = false;
}

/**
 * Get total elapsed ms, excluding any paused time.
 */
function getSlaElapsed(requestId) {
  const timer = db.slaTimers[requestId];
  if (!timer) return 0;
  const endTime = timer.completedAt || Date.now();
  let elapsed = endTime - timer.startTime - timer.pausedDuration;
  if (timer.isPaused && timer.pausedAt) {
    elapsed -= (endTime - timer.pausedAt);
  }
  return Math.max(0, elapsed);
}

/**
 * Get a snapshot of the SLA status for a request.
 */
function getSlaStatus(requestId) {
  const timer = db.slaTimers[requestId];
  if (!timer) {
    return { isActive: false, isPaused: false, isCompleted: false, elapsedTime: 0, startTime: null };
  }
  return {
    isActive: true,
    isPaused: timer.isPaused,
    isCompleted: !!timer.completedAt,
    elapsedTime: getSlaElapsed(requestId),
    startTime: new Date(timer.startTime).toISOString(),
    completedAt: timer.completedAt ? new Date(timer.completedAt).toISOString() : null
  };
}

// ─── CRUD Helpers ────────────────────────────────────────────────────────────

function findById(collection, id) {
  return collection.find(item => item.id === id) || null;
}

function updateById(collection, id, updates) {
  const index = collection.findIndex(item => item.id === id);
  if (index === -1) return null;
  collection[index] = { ...collection[index], ...updates, updatedDate: new Date().toISOString() };
  return collection[index];
}

module.exports = {
  db,
  startSla,
  pauseSla,
  resumeSla,
  stopSla,
  getSlaElapsed,
  getSlaStatus,
  findById,
  updateById
};
