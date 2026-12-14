import axios from 'axios';

// Using relative '/api' leverages Vite's proxy directly (same-origin, zero CORS issues)
// Also works if backend is accessed directly
const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (user) {
      config.headers['X-User-Id'] = user.id;
      config.headers['X-User-Role'] = user.role;
    }
  } catch {}
  return config;
});

export default api;
