'use strict';

/**
 * Task model factory
 */
function createTask(data) {
  return {
    id: data.id,
    requestId: data.requestId,
    title: data.title,
    description: data.description || '',
    assignedGroup: data.assignedGroup || 'Travel Desk Support Group',
    status: data.status || 'Pending',   // Pending | InProgress | Completed
    completedAt: data.completedAt || null,
    completedBy: data.completedBy || null,
    createdDate: data.createdDate || new Date().toISOString(),
    updatedDate: data.updatedDate || new Date().toISOString()
  };
}

module.exports = { createTask };
