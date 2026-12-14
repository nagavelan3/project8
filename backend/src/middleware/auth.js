'use strict';

const { db } = require('../data/mockDatabase');

/**
 * Simple auth middleware.
 * Reads X-User-Id header and attaches the matching user to req.user.
 * If the header is absent, req.user is null (routes decide whether to enforce it).
 */
function authMiddleware(req, res, next) {
  try {
    const userId = req.headers['x-user-id'];
    if (userId) {
      const user = db.users.find(u => u.id === userId) || null;
      req.user = user;
    } else {
      req.user = null;
    }
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = authMiddleware;
