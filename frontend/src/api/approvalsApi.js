import api from './axios';

export const getPendingApprovals = () => api.get('/approvals/pending');
