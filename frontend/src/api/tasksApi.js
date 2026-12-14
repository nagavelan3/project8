import api from './axios';

export const getTasks = (params = {}) => api.get('/tasks', { params });
export const completeTask = (id, data) => api.put(`/tasks/${id}/complete`, data);
