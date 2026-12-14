'use strict';

const { v4: uuidv4 } = require('uuid');
const { db, startSla, pauseSla, resumeSla, stopSla, updateById } = require('../data/mockDatabase');
const { createTask } = require('../models/Task');
const { sendApprovalRequest, sendRejectionEmail, sendClosureEmail } = require('./emailService');
const { getWeather } = require('./weatherService');
const { generateRecommendation } = require('./recommendationEngine');

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Map tripType to an assigned support group.
 */
function getGroupByTripType(tripType) {
  switch (tripType) {
    case 'Vacation':  return 'Leisure Travel Team';
    case 'Business':  return 'Corporate Travel Desk';
    case 'Adventure': return 'Adventure Travel Support';
    default:          return 'Travel Desk Support Group';
  }
}

/**
 * Create the 3 standard fulfillment tasks for a request.
 * All 3 tasks must be assigned to: Travel Desk Support Group
 */
function createFulfillmentTasks(requestId) {
  const titles = [
    'Check weather conditions for requested travel date',
    'Generate travel recommendation',
    'Share recommendation with requester'
  ];
  const now = new Date().toISOString();
  titles.forEach(title => {
    db.tasks.push(createTask({
      id: uuidv4(),
      requestId,
      title,
      assignedGroup: 'Travel Desk Support Group',
      status: 'Pending',
      completionStatus: 'Pending',
      createdDate: now,
      updatedDate: now
    }));
  });
}

// ─── Core Workflow Functions ──────────────────────────────────────────────────

/**
 * Called when a new TravelRequest is created.
 * - Makes exactly ONE API request for destination and travel date
 * - High budget → PendingApproval, SLA paused, manager notified
 * - Low/Medium budget → Approved, group assigned, 3 tasks created, SLA running immediately
 * - Generated recommendation stored as a comment in request details
 */
async function processNewRequest(request) {
  let weatherData = null;
  let recommendation = null;
  const comments = [];

  // Exactly ONE call to the weather service per submission
  try {
    weatherData = await getWeather(request.destinationCity, request.travelDate);
    recommendation = generateRecommendation(weatherData, request.tripType);
    
    // Add generated recommendation as an official system comment
    comments.push({
      id: uuidv4(),
      author: 'Weather Recommendation Engine',
      role: 'System',
      text: recommendation,
      type: 'recommendation',
      createdAt: new Date().toISOString()
    });
  } catch (err) {
    console.warn('⚠️  Could not fetch weather during processNewRequest:', err.message);
    recommendation = 'Weather data currently unavailable — please recheck local forecasts.';
    comments.push({
      id: uuidv4(),
      author: 'Weather Recommendation Engine',
      role: 'System',
      text: recommendation,
      type: 'recommendation',
      createdAt: new Date().toISOString()
    });
  }

  if (request.budgetRange === 'High') {
    // High Budget: Needs Manager Approval
    updateById(db.requests, request.id, {
      approvalStatus: 'PendingApproval',
      status: 'Open',
      completionStatus: 'InProgress',
      weatherData,
      recommendation,
      comments
    });
    // Start SLA timer, then immediately pause while awaiting manager approval
    startSla(request.id);
    pauseSla(request.id);
    
    // Send approval request notification to manager
    const updated = db.requests.find(r => r.id === request.id);
    sendApprovalRequest(updated);
  } else {
    // Low / Medium Budget: Skip approval, proceed directly to post-approval processing
    const assignedGroup = getGroupByTripType(request.tripType);
    updateById(db.requests, request.id, {
      approvalStatus: 'Approved',
      status: 'Open',
      completionStatus: 'InProgress',
      assignedGroup,
      weatherData,
      recommendation,
      comments
    });
    // SLA timer starts immediately
    startSla(request.id);
    // Create the 3 fulfillment tasks immediately
    createFulfillmentTasks(request.id);
  }
}

/**
 * Approve a pending request (by manager).
 * - Sets approval status to Approved
 * - Resumes the SLA timer
 * - Assigns group based on tripType
 * - Creates 3 fulfillment tasks assigned to Travel Desk Support Group
 */
function approveRequest(requestId, approverId, comment) {
  const request = db.requests.find(r => r.id === requestId);
  if (!request) throw new Error(`Request ${requestId} not found`);

  const approver = db.users.find(u => u.id === approverId) || { id: approverId, name: 'Manager' };
  const historyEntry = {
    action: 'Approved',
    actor: { id: approver.id, name: approver.name },
    comment: comment || 'Request approved.',
    timestamp: new Date().toISOString()
  };

  const newComments = [...(request.comments || [])];
  if (comment) {
    newComments.push({
      id: uuidv4(),
      author: approver.name,
      role: 'Manager',
      text: `Approved: ${comment}`,
      type: 'approval',
      createdAt: new Date().toISOString()
    });
  }

  const assignedGroup = getGroupByTripType(request.tripType);

  updateById(db.requests, requestId, {
    approvalStatus: 'Approved',
    status: 'Open',
    completionStatus: 'InProgress',
    assignedGroup,
    comments: newComments,
    approvalHistory: [...(request.approvalHistory || []), historyEntry]
  });

  // Resume SLA timer
  resumeSla(requestId);

  // Create fulfillment tasks immediately after approval
  createFulfillmentTasks(requestId);

  return db.requests.find(r => r.id === requestId);
}

/**
 * Reject a pending request (by manager).
 * - Immediately change request status to Closed
 * - Set approval status to Rejected
 * - Stop all remaining workflow activities (freeze SLA, no fulfillment tasks)
 * - Send exact email notification: "Your travel recommendation request has been rejected."
 */
function rejectRequest(requestId, approverId, comment) {
  const request = db.requests.find(r => r.id === requestId);
  if (!request) throw new Error(`Request ${requestId} not found`);

  const approver = db.users.find(u => u.id === approverId) || { id: approverId, name: 'Manager' };
  const historyEntry = {
    action: 'Rejected',
    actor: { id: approver.id, name: approver.name },
    comment: comment || 'Request rejected.',
    timestamp: new Date().toISOString()
  };

  const newComments = [...(request.comments || [])];
  if (comment) {
    newComments.push({
      id: uuidv4(),
      author: approver.name,
      role: 'Manager',
      text: `Rejected: ${comment}`,
      type: 'rejection',
      createdAt: new Date().toISOString()
    });
  }

  updateById(db.requests, requestId, {
    approvalStatus: 'Rejected',
    status: 'Closed',
    completionStatus: 'InProgress',
    comments: newComments,
    approvalHistory: [...(request.approvalHistory || []), historyEntry]
  });

  // Freeze SLA timer
  stopSla(requestId);

  const updated = db.requests.find(r => r.id === requestId);
  // Send email notification with exact required text
  sendRejectionEmail(updated);

  return updated;
}

/**
 * Check if all three fulfillment tasks are completed.
 * - When all 3 completed: change status to Closed, completionStatus to Completed
 * - Send closure email: "Your travel recommendation has been generated successfully. Have a safe trip!"
 * - Freeze SLA timer
 */
function checkTaskCompletion(requestId) {
  const tasks = db.tasks.filter(t => t.requestId === requestId);
  if (!tasks.length) return;

  const allDone = tasks.length === 3 && tasks.every(t => t.status === 'Completed');
  if (!allDone) return;

  updateById(db.requests, requestId, {
    status: 'Closed',
    completionStatus: 'Completed'
  });

  // Freeze SLA timer upon full completion
  stopSla(requestId);

  const request = db.requests.find(r => r.id === requestId);
  if (request) {
    sendClosureEmail(request);
  }
}

module.exports = {
  processNewRequest,
  approveRequest,
  rejectRequest,
  checkTaskCompletion,
  getGroupByTripType,
  createFulfillmentTasks
};
