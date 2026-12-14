'use strict';

/**
 * Notification model factory
 */
function createNotification(data) {
  return {
    id: data.id,
    requestId: data.requestId || null,
    type: data.type || 'email',           // email | system
    to: data.to,
    subject: data.subject,
    body: data.body,
    sentAt: data.sentAt || new Date().toISOString(),
    read: data.read || false
  };
}

module.exports = { createNotification };
