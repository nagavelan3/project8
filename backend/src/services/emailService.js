'use strict';

const { v4: uuidv4 } = require('uuid');
const { db } = require('../data/mockDatabase');
const { createNotification } = require('../models/Notification');

/**
 * Core email sender — stores the email as a notification in the mock database.
 */
function sendEmail(to, subject, body, requestId = null) {
  const notification = createNotification({
    id: uuidv4(),
    requestId,
    type: 'email',
    to,
    subject,
    body,
    sentAt: new Date().toISOString(),
    read: false
  });
  db.notifications.push(notification);
  console.log(`📧  Email sent → ${to} | Subject: ${subject}`);
  return notification;
}

/**
 * Notify the manager that a high-budget request is awaiting approval.
 */
function sendApprovalRequest(request) {
  // Find the first manager in the users list
  const manager = db.users.find(u => u.role === 'manager');
  const managerEmail = manager ? manager.email : 'manager@demo.com';

  return sendEmail(
    managerEmail,
    `Approval Required — ${request.requestNumber}`,
    `A new high-budget travel request (${request.requestNumber}) from ${request.requester.name} ` +
    `to ${request.destinationCity} requires your approval. ` +
    `Please review and approve or reject the request.`,
    request.id
  );
}

/**
 * Inform the requester that their request was rejected.
 */
function sendRejectionEmail(request) {
  return sendEmail(
    request.requester.email,
    `Travel Request Rejected — ${request.requestNumber}`,
    'Your travel recommendation request has been rejected.',
    request.id
  );
}

/**
 * Inform the requester that their recommendation is ready.
 */
function sendClosureEmail(request) {
  return sendEmail(
    request.requester.email,
    `Travel Recommendation Ready — ${request.requestNumber}`,
    'Your travel recommendation has been generated successfully. Have a safe trip!',
    request.id
  );
}

module.exports = { sendEmail, sendApprovalRequest, sendRejectionEmail, sendClosureEmail };
