'use strict';

/**
 * TravelRequest model factory
 */
function createTravelRequest(data) {
  return {
    id: data.id,
    requestNumber: data.requestNumber,
    requester: data.requester,              // { id, name, email, role }
    destinationCity: data.destinationCity,
    travelDate: data.travelDate,
    tripType: data.tripType,                // Vacation | Business | Adventure
    budgetRange: data.budgetRange,          // High | Medium | Low
    specialNeeds: data.specialNeeds || '',
    notes: data.notes || '',
    approvalStatus: data.approvalStatus || 'None',  // None | PendingApproval | Approved | Rejected
    status: data.status || 'Open',                  // Open | Closed
    completionStatus: data.completionStatus || 'InProgress', // InProgress | Completed
    assignedGroup: data.assignedGroup || null,
    weatherData: data.weatherData || null,
    recommendation: data.recommendation || null,
    comments: data.comments || [],                  // Array of comment objects
    approvalHistory: data.approvalHistory || [],
    slaStatus: data.slaStatus || {
      isActive: false,
      isPaused: false,
      isCompleted: false,
      elapsedTime: 0,
      startTime: null
    },
    createdDate: data.createdDate || new Date().toISOString(),
    updatedDate: data.updatedDate || new Date().toISOString()
  };
}

module.exports = { createTravelRequest };
