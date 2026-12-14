import api from './axios';

export const getRequests = (params = {}) => api.get('/requests', { params });
export const getRequest = (id) => api.get(`/requests/${id}`);
export const createRequest = (data) => api.post('/requests', data);
export const approveRequest = (id, data) => api.put(`/requests/${id}/approve`, data);
export const rejectRequest = (id, data) => api.put(`/requests/${id}/reject`, data);
export const addComment = (id, data) => api.post(`/requests/${id}/comments`, data);
