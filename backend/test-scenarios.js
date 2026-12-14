/**
 * Automated Verification Suite for Assessment Business Rules & Workflow Lifecycle
 * Run with: node test-scenarios.js
 */

const assert = require('assert');
const { db, startSla, pauseSla, resumeSla, getSlaStatus } = require('./src/data/mockDatabase');
const { seedDemoData } = require('./src/data/demoData');
const { getWeather, getMockWeather } = require('./src/services/weatherService');
const { generateRecommendation } = require('./src/services/recommendationEngine');
const {
  processNewRequest,
  approveRequest,
  rejectRequest,
  checkTaskCompletion,
  getGroupByTripType,
  createFulfillmentTasks
} = require('./src/services/workflowService');
const { createTravelRequest } = require('./src/models/TravelRequest');
const { v4: uuidv4 } = require('uuid');

async function runAllTests() {
  console.log('\n======================================================');
  console.log('🧪 RUNNING ASSESSMENT VERIFICATION SUITE');
  console.log('======================================================\n');

  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`✅ Passed [Scenario ${total}]: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ Failed [Scenario ${total}]: ${name}`);
      console.error(err);
    }
  }

  async function asyncTest(name, fn) {
    total++;
    try {
      await fn();
      console.log(`✅ Passed [Scenario ${total}]: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ Failed [Scenario ${total}]: ${name}`);
      console.error(err);
    }
  }

  // 1. Seed initial data
  seedDemoData();

  // Test Scenario 7 & 8: High Budget vs Low/Medium Budget Workflow
  await asyncTest('Low/Medium budget skips manager approval and auto-assigns group & creates 3 tasks', async () => {
    const today = new Date();
    const futureDate = new Date(today.getTime() + 7 * 86400000).toISOString().split('T')[0];

    const lowReq = createTravelRequest({
      id: uuidv4(),
      requestNumber: 'REQ-TEST-LOW',
      requester: { id: 'user1', name: 'Alice Johnson', email: 'alice@demo.com', role: 'requester' },
      destinationCity: 'Rome',
      travelDate: futureDate,
      tripType: 'Vacation',
      budgetRange: 'Low',
      specialNeeds: 'No'
    });
    db.requests.push(lowReq);

    await processNewRequest(lowReq);
    const saved = db.requests.find(r => r.id === lowReq.id);

    assert.strictEqual(saved.approvalStatus, 'Approved', 'Low budget should be auto-approved');
    assert.strictEqual(saved.assignedGroup, 'Leisure Travel Team', 'Vacation must assign to Leisure Travel Team');
    assert.strictEqual(saved.status, 'Open');
    
    // Check exactly 3 fulfillment tasks created for this request
    const tasks = db.tasks.filter(t => t.requestId === lowReq.id);
    assert.strictEqual(tasks.length, 3, 'Must create exactly 3 fulfillment tasks');
    tasks.forEach(t => {
      assert.strictEqual(t.assignedGroup, 'Travel Desk Support Group');
      assert.strictEqual(t.status, 'Pending');
    });

    // SLA must be active and not paused
    const sla = getSlaStatus(lowReq.id);
    assert.strictEqual(sla.isActive, true);
    assert.strictEqual(sla.isPaused, false);
  });

  await asyncTest('High budget automatically sets PendingApproval, pauses SLA, and notifies manager', async () => {
    const today = new Date();
    const futureDate = new Date(today.getTime() + 10 * 86400000).toISOString().split('T')[0];

    const highReq = createTravelRequest({
      id: uuidv4(),
      requestNumber: 'REQ-TEST-HIGH',
      requester: { id: 'user1', name: 'Alice Johnson', email: 'alice@demo.com', role: 'requester' },
      destinationCity: 'Tokyo',
      travelDate: futureDate,
      tripType: 'Business',
      budgetRange: 'High',
      specialNeeds: 'No'
    });
    db.requests.push(highReq);

    const initialNotifCount = db.notifications.length;
    await processNewRequest(highReq);
    const saved = db.requests.find(r => r.id === highReq.id);

    assert.strictEqual(saved.approvalStatus, 'PendingApproval', 'High budget must require approval');
    assert.strictEqual(saved.assignedGroup, null, 'Group should not be assigned before approval');
    
    // Tasks should NOT be created before approval
    const tasks = db.tasks.filter(t => t.requestId === highReq.id);
    assert.strictEqual(tasks.length, 0, 'No tasks should be created for unapproved request');

    // SLA must be paused
    const sla = getSlaStatus(highReq.id);
    assert.strictEqual(sla.isActive, true);
    assert.strictEqual(sla.isPaused, true, 'SLA must be paused while waiting for approval');

    // Notification must be dispatched to manager
    assert.strictEqual(db.notifications.length, initialNotifCount + 1);
    const notif = db.notifications[db.notifications.length - 1];
    assert.strictEqual(notif.to, 'bob@demo.com');
  });

  // Test Scenario 9: Manager Approves Request
  test('Manager approves: resumes SLA, assigns group by TripType, creates 3 tasks for Travel Desk Support Group', () => {
    const highReq = db.requests.find(r => r.requestNumber === 'REQ-TEST-HIGH');
    assert(highReq, 'High request must exist');

    const approved = approveRequest(highReq.id, 'user2', 'Approved budget for strategic summit');
    assert.strictEqual(approved.approvalStatus, 'Approved');
    assert.strictEqual(approved.assignedGroup, 'Corporate Travel Desk', 'Business must route to Corporate Travel Desk');

    // SLA resumed
    const sla = getSlaStatus(highReq.id);
    assert.strictEqual(sla.isPaused, false, 'SLA timer must resume after approval');

    // 3 fulfillment tasks created
    const tasks = db.tasks.filter(t => t.requestId === highReq.id);
    assert.strictEqual(tasks.length, 3, 'Must create exactly 3 tasks upon approval');
    assert.strictEqual(tasks[0].title, 'Check weather conditions for requested travel date');
    assert.strictEqual(tasks[1].title, 'Generate travel recommendation');
    assert.strictEqual(tasks[2].title, 'Share recommendation with requester');
    tasks.forEach(t => assert.strictEqual(t.assignedGroup, 'Travel Desk Support Group'));
  });

  // Test Scenario 10: Manager Rejects Request
  test('Manager rejects: sets status=Closed, approval=Rejected, sends exact email text, stops workflow', () => {
    const today = new Date();
    const rejectTarget = createTravelRequest({
      id: uuidv4(),
      requestNumber: 'REQ-TEST-REJECT',
      requester: { id: 'user1', name: 'Alice Johnson', email: 'alice@demo.com', role: 'requester' },
      destinationCity: 'London',
      travelDate: new Date(today.getTime() + 14 * 86400000).toISOString().split('T')[0],
      tripType: 'Adventure',
      budgetRange: 'High',
      approvalStatus: 'PendingApproval'
    });
    db.requests.push(rejectTarget);
    startSla(rejectTarget.id);
    pauseSla(rejectTarget.id);

    const rejected = rejectRequest(rejectTarget.id, 'user2', 'Travel budget exceeded');
    assert.strictEqual(rejected.status, 'Closed', 'Status must immediately be Closed');
    assert.strictEqual(rejected.approvalStatus, 'Rejected', 'ApprovalStatus must be Rejected');

    // No tasks should be created
    const tasks = db.tasks.filter(t => t.requestId === rejectTarget.id);
    assert.strictEqual(tasks.length, 0, 'No tasks must be created for rejected requests');

    // Verify exact required rejection email text
    const rejectionEmail = db.notifications.find(n => n.requestId === rejectTarget.id && n.subject.includes('Rejected'));
    assert(rejectionEmail, 'Rejection email notification must be generated');
    assert.strictEqual(
      rejectionEmail.body,
      'Your travel recommendation request has been rejected.',
      'Rejection email body must match exact required text'
    );
  });

  // Test Scenario 11: All 3 Tasks Completed -> Auto Close + Closure Email
  test('All three tasks completed: automatically closes request, sets completionStatus=Completed, sends exact email', () => {
    const highReq = db.requests.find(r => r.requestNumber === 'REQ-TEST-HIGH');
    const tasks = db.tasks.filter(t => t.requestId === highReq.id);
    assert.strictEqual(tasks.length, 3);

    // Complete task 1 and 2
    tasks[0].status = 'Completed';
    checkTaskCompletion(highReq.id);
    let req = db.requests.find(r => r.id === highReq.id);
    assert.strictEqual(req.status, 'Open', 'Request must remain open until ALL 3 tasks are completed');

    tasks[1].status = 'Completed';
    checkTaskCompletion(highReq.id);
    req = db.requests.find(r => r.id === highReq.id);
    assert.strictEqual(req.status, 'Open', 'Request must remain open until task 3 is completed');

    // Complete task 3
    tasks[2].status = 'Completed';
    checkTaskCompletion(highReq.id);
    req = db.requests.find(r => r.id === highReq.id);
    assert.strictEqual(req.status, 'Closed', 'Request must be Closed when all 3 tasks complete');
    assert.strictEqual(req.completionStatus, 'Completed', 'completionStatus must be Completed');

    // Check exact required closure email
    const closureEmail = db.notifications.find(n => n.requestId === highReq.id && n.body.includes('generated successfully'));
    assert(closureEmail, 'Closure email must be generated');
    assert.strictEqual(
      closureEmail.body,
      'Your travel recommendation has been generated successfully. Have a safe trip!',
      'Closure email body must match exact required text'
    );
  });

  // Test Scenario 9b: Group Routing for Adventure Trip
  test('Group assignment routing: Adventure -> Adventure Travel Support, Vacation -> Leisure, Business -> Corporate', () => {
    assert.strictEqual(getGroupByTripType('Vacation'), 'Leisure Travel Team');
    assert.strictEqual(getGroupByTripType('Business'), 'Corporate Travel Desk');
    assert.strictEqual(getGroupByTripType('Adventure'), 'Adventure Travel Support');
  });

  // Test Scenario 12: Weather Recommendation Engine Outputs
  test('Weather Recommendation Engine generates required specific output strings', () => {
    // Rainy adventure
    const rec1 = generateRecommendation({ condition: 'Rain', temperature: 20, rainProbability: 80 }, 'Adventure');
    assert.strictEqual(rec1, 'Rain is expected — check outdoor activity safety and consider rescheduling adventure activities.');

    // General rain
    const rec2 = generateRecommendation({ condition: 'Rain', temperature: 22, rainProbability: 70 }, 'Vacation');
    assert.strictEqual(rec2, 'High chance of rain — carry an umbrella and plan indoor activities.');

    // Hot weather
    const rec3 = generateRecommendation({ condition: 'Clouds', temperature: 35, rainProbability: 10 }, 'Business');
    assert.strictEqual(rec3, 'Hot temperatures expected — stay hydrated and avoid long outdoor walks.');

    // High UV
    const rec4 = generateRecommendation({ condition: 'Clear', temperature: 28, uvIndex: 9, rainProbability: 5 }, 'Business');
    assert.strictEqual(rec4, 'High UV levels expected — use sunscreen and avoid prolonged sun exposure.');

    // Sunny Vacation
    const rec5 = generateRecommendation({ condition: 'Clear', temperature: 24, uvIndex: 5, rainProbability: 0 }, 'Vacation');
    assert.strictEqual(rec5, 'Expect sunny skies — perfect for outdoor sightseeing!');

    // Beyond forecast range (qualified fallback)
    const rec6 = generateRecommendation({ condition: 'Clear', temperature: 24, uvIndex: 5, rainProbability: 0, isUnavailable: true }, 'Vacation');
    assert(rec6.includes('Forecast data unavailable'), 'Beyond range must qualify fallback recommendation');
    assert(rec6.includes('Expect sunny skies — perfect for outdoor sightseeing!'));
  });

  // Test Weather API Single Call & Response Parsing
  await asyncTest('Weather Service returns single call response with all 6 required metrics', async () => {
    const today = new Date().toISOString().split('T')[0];
    const data = await getWeather('Paris', today);
    assert(data.city, 'City must be present');
    assert(typeof data.temperature === 'number', 'Temperature must be number');
    assert(data.condition, 'Condition must be present');
    assert(typeof data.rainProbability === 'number', 'Rain probability must be number');
    assert(typeof data.humidity === 'number', 'Humidity must be number');
    assert(typeof data.windSpeed === 'number', 'Wind speed must be number');
    assert(typeof data.uvIndex === 'number', 'UV index must be number');
  });

  console.log('\n======================================================');
  console.log(`🏁 TEST RESULTS: ${passed}/${total} SCENARIOS PASSED`);
  console.log('======================================================\n');
}

runAllTests().catch(console.error);
