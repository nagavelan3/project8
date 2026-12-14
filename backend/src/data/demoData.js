'use strict';

const { v4: uuidv4 } = require('uuid');
const { db, startSla, pauseSla, stopSla } = require('./mockDatabase');
const { createTravelRequest } = require('../models/TravelRequest');
const { createTask } = require('../models/Task');
const { createNotification } = require('../models/Notification');

/**
 * Seed users, requests, tasks, and notifications into the in-memory database.
 * Called once on server startup.
 */
function seedDemoData() {
  // Clear any existing
  db.users = [];
  db.requests = [];
  db.tasks = [];
  db.notifications = [];
  db.slaTimers = {};

  // ── Users ──────────────────────────────────────────────────────────────────
  db.users.push(
    { id: 'user1', name: 'Alice Johnson', email: 'alice@demo.com', role: 'requester', password: 'demo123' },
    { id: 'user2', name: 'Bob Manager',   email: 'bob@demo.com',   role: 'manager',   password: 'demo123' },
    { id: 'user3', name: 'Carol Support', email: 'carol@demo.com', role: 'support',   password: 'demo123' }
  );

  const alice = db.users[0];
  const bob   = db.users[1];

  const now = new Date();
  const daysAgo = n => new Date(now - n * 86400000).toISOString();

  // ── REQ-001: Paris, Vacation, High → PendingApproval (Open, SLA Paused) ───
  const req1Recommendation = 'High chance of rain — carry an umbrella and plan indoor activities.';
  const req1 = createTravelRequest({
    id: uuidv4(),
    requestNumber: 'REQ-001',
    requester: { id: alice.id, name: alice.name, email: alice.email, role: alice.role },
    destinationCity: 'Paris',
    travelDate: new Date(now.getTime() + 10 * 86400000).toISOString().split('T')[0],
    tripType: 'Vacation',
    budgetRange: 'High',
    specialNeeds: 'Yes',
    notes: 'Wheelchair accessible vehicle required upon arrival.',
    approvalStatus: 'PendingApproval',
    status: 'Open',
    completionStatus: 'InProgress',
    assignedGroup: null,
    weatherData: {
      city: 'Paris',
      temperature: 18,
      condition: 'Rain',
      description: 'moderate rain showers',
      humidity: 78,
      windSpeed: 14,
      rainProbability: 75,
      uvIndex: 4,
      isForecast: true,
      isUnavailable: false,
      forecastType: 'Forecast Data (7-14 Day Range)',
      source: 'mock'
    },
    recommendation: req1Recommendation,
    comments: [
      {
        id: uuidv4(),
        author: 'Weather Recommendation Engine',
        role: 'System',
        text: req1Recommendation,
        type: 'recommendation',
        createdAt: daysAgo(2)
      }
    ],
    approvalHistory: [],
    createdDate: daysAgo(2),
    updatedDate: daysAgo(2)
  });
  db.requests.push(req1);
  startSla(req1.id);
  pauseSla(req1.id);

  // Notification for manager
  db.notifications.push(createNotification({
    id: uuidv4(),
    requestId: req1.id,
    type: 'email',
    to: bob.email,
    subject: 'Approval Required — REQ-001',
    body: 'A new high-budget travel request (REQ-001) from Alice Johnson to Paris requires your approval. Please review and approve or reject the request.',
    sentAt: daysAgo(2),
    read: false
  }));

  // ── REQ-002: Tokyo, Business, Medium → Approved, tasks created, SLA active ─
  const req2Id = uuidv4();
  const req2Recommendation = 'Weather conditions are moderate — enjoy your trip!';
  const req2 = createTravelRequest({
    id: req2Id,
    requestNumber: 'REQ-002',
    requester: { id: alice.id, name: alice.name, email: alice.email, role: alice.role },
    destinationCity: 'Tokyo',
    travelDate: new Date(now.getTime() + 5 * 86400000).toISOString().split('T')[0],
    tripType: 'Business',
    budgetRange: 'Medium',
    specialNeeds: 'No',
    notes: '',
    approvalStatus: 'Approved',
    status: 'Open',
    completionStatus: 'InProgress',
    assignedGroup: 'Corporate Travel Desk',
    weatherData: {
      city: 'Tokyo',
      temperature: 22,
      condition: 'Clear',
      description: 'clear sky',
      humidity: 55,
      windSpeed: 8,
      rainProbability: 10,
      uvIndex: 6,
      isForecast: true,
      isUnavailable: false,
      forecastType: '5-Day Live Forecast',
      source: 'mock'
    },
    recommendation: req2Recommendation,
    comments: [
      {
        id: uuidv4(),
        author: 'Weather Recommendation Engine',
        role: 'System',
        text: req2Recommendation,
        type: 'recommendation',
        createdAt: daysAgo(3)
      },
      {
        id: uuidv4(),
        author: 'System Workflow',
        role: 'System',
        text: 'Automatic approval granted for Medium budget. Request assigned to Corporate Travel Desk.',
        type: 'approval',
        createdAt: daysAgo(3)
      }
    ],
    approvalHistory: [
      {
        action: 'Approved',
        actor: { id: 'system', name: 'Auto-Approval Engine' },
        comment: 'Auto-approved (Medium budget)',
        timestamp: daysAgo(3)
      }
    ],
    createdDate: daysAgo(3),
    updatedDate: daysAgo(1)
  });
  db.requests.push(req2);
  startSla(req2.id);

  // Tasks for REQ-002 (Task 1 completed, Tasks 2 and 3 pending)
  const taskTitles = [
    'Check weather conditions for requested travel date',
    'Generate travel recommendation',
    'Share recommendation with requester'
  ];
  db.tasks.push(createTask({
    id: uuidv4(),
    requestId: req2.id,
    title: taskTitles[0],
    assignedGroup: 'Travel Desk Support Group',
    status: 'Completed',
    completionStatus: 'Completed',
    completedAt: daysAgo(1),
    completedBy: { id: 'user3', name: 'Carol Support' },
    createdDate: daysAgo(3),
    updatedDate: daysAgo(1)
  }));
  db.tasks.push(createTask({
    id: uuidv4(),
    requestId: req2.id,
    title: taskTitles[1],
    assignedGroup: 'Travel Desk Support Group',
    status: 'Pending',
    completionStatus: 'Pending',
    createdDate: daysAgo(3),
    updatedDate: daysAgo(3)
  }));
  db.tasks.push(createTask({
    id: uuidv4(),
    requestId: req2.id,
    title: taskTitles[2],
    assignedGroup: 'Travel Desk Support Group',
    status: 'Pending',
    completionStatus: 'Pending',
    createdDate: daysAgo(3),
    updatedDate: daysAgo(3)
  }));

  // ── REQ-003: Bali, Adventure, Low → Closed / Completed ───────────────────
  const req3Id = uuidv4();
  const req3Recommendation = 'High UV levels expected — use sunscreen and avoid prolonged sun exposure.';
  const req3 = createTravelRequest({
    id: req3Id,
    requestNumber: 'REQ-003',
    requester: { id: alice.id, name: alice.name, email: alice.email, role: alice.role },
    destinationCity: 'Bali',
    travelDate: daysAgo(-5).split('T')[0],
    tripType: 'Adventure',
    budgetRange: 'Low',
    specialNeeds: 'No',
    notes: '',
    approvalStatus: 'Approved',
    status: 'Closed',
    completionStatus: 'Completed',
    assignedGroup: 'Adventure Travel Support',
    weatherData: {
      city: 'Bali',
      temperature: 30,
      condition: 'Clear',
      description: 'sunny and hot',
      humidity: 70,
      windSpeed: 10,
      rainProbability: 5,
      uvIndex: 9,
      isForecast: false,
      isUnavailable: false,
      forecastType: 'Current Weather',
      source: 'mock'
    },
    recommendation: req3Recommendation,
    comments: [
      {
        id: uuidv4(),
        author: 'Weather Recommendation Engine',
        role: 'System',
        text: req3Recommendation,
        type: 'recommendation',
        createdAt: daysAgo(10)
      },
      {
        id: uuidv4(),
        author: 'Carol Support',
        role: 'Support',
        text: 'All 3 fulfillment tasks completed. Itinerary shared with traveler.',
        type: 'user',
        createdAt: daysAgo(5)
      }
    ],
    approvalHistory: [
      {
        action: 'Approved',
        actor: { id: 'system', name: 'Auto-Approval Engine' },
        comment: 'Auto-approved (Low budget)',
        timestamp: daysAgo(10)
      }
    ],
    createdDate: daysAgo(10),
    updatedDate: daysAgo(5)
  });
  db.requests.push(req3);
  startSla(req3.id);
  stopSla(req3.id);

  // All 3 Completed tasks for REQ-003
  taskTitles.forEach(title => {
    db.tasks.push(createTask({
      id: uuidv4(),
      requestId: req3.id,
      title,
      assignedGroup: 'Travel Desk Support Group',
      status: 'Completed',
      completionStatus: 'Completed',
      completedAt: daysAgo(5),
      completedBy: { id: 'user3', name: 'Carol Support' },
      createdDate: daysAgo(10),
      updatedDate: daysAgo(5)
    }));
  });

  // Closure notification for REQ-003 with EXACT required text
  db.notifications.push(createNotification({
    id: uuidv4(),
    requestId: req3.id,
    type: 'email',
    to: alice.email,
    subject: 'Travel Recommendation Ready — REQ-003',
    body: 'Your travel recommendation has been generated successfully. Have a safe trip!',
    sentAt: daysAgo(5),
    read: true
  }));

  // ── REQ-004: New York, Business, High → Rejected / Closed ─────────────────
  const req4Id = uuidv4();
  const req4 = createTravelRequest({
    id: req4Id,
    requestNumber: 'REQ-004',
    requester: { id: alice.id, name: alice.name, email: alice.email, role: alice.role },
    destinationCity: 'New York',
    travelDate: new Date(now.getTime() + 30 * 86400000).toISOString().split('T')[0],
    tripType: 'Business',
    budgetRange: 'High',
    specialNeeds: 'No',
    notes: 'Q1 planning summit',
    approvalStatus: 'Rejected',
    status: 'Closed',
    completionStatus: 'InProgress',
    assignedGroup: null,
    weatherData: {
      city: 'New York',
      temperature: 15,
      condition: 'Clouds',
      description: 'broken clouds',
      humidity: 50,
      windSpeed: 15,
      rainProbability: 20,
      uvIndex: 4,
      isForecast: false,
      isUnavailable: true,
      forecastType: 'Historical Seasonal Climate (Forecast Unavailable)',
      forecastNote: 'Forecast data is unavailable for travel dates beyond 14 days (30 days away). Displaying qualified seasonal climate averages.',
      source: 'mock'
    },
    recommendation: 'Forecast data unavailable beyond forecast range (seasonal climate averages used): Weather conditions are moderate — enjoy your trip! Please verify live forecasts closer to your departure date.',
    comments: [
      {
        id: uuidv4(),
        author: 'Weather Recommendation Engine',
        role: 'System',
        text: 'Forecast data unavailable beyond forecast range (seasonal climate averages used): Weather conditions are moderate — enjoy your trip! Please verify live forecasts closer to your departure date.',
        type: 'recommendation',
        createdAt: daysAgo(4)
      },
      {
        id: uuidv4(),
        author: bob.name,
        role: 'Manager',
        text: 'Rejected: Budget not approved for this quarter.',
        type: 'rejection',
        createdAt: daysAgo(1)
      }
    ],
    approvalHistory: [
      {
        action: 'Rejected',
        actor: { id: bob.id, name: bob.name },
        comment: 'Budget not approved for this quarter',
        timestamp: daysAgo(1)
      }
    ],
    createdDate: daysAgo(4),
    updatedDate: daysAgo(1)
  });
  db.requests.push(req4);
  startSla(req4.id);
  stopSla(req4.id);

  // Rejection notification for REQ-004 with EXACT required text
  db.notifications.push(createNotification({
    id: uuidv4(),
    requestId: req4.id,
    type: 'email',
    to: alice.email,
    subject: 'Travel Request Rejected — REQ-004',
    body: 'Your travel recommendation request has been rejected.',
    sentAt: daysAgo(1),
    read: false
  }));

  console.log('✅ Demo data seeded: 3 users, 4 requests, tasks, and notifications loaded.');
}

module.exports = { seedDemoData };
