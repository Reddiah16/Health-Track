import axios from 'axios';

// Get API base URL from environment variable
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

console.log('API Base URL:', API_BASE_URL); // For debugging

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: (userData) => api.post('/api/auth/register', userData),
  login: (formData) => {
    const params = new URLSearchParams();
    params.append('username', formData.username);
    params.append('password', formData.password);
    return api.post('/api/auth/login', params, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },
  getCurrentUser: () => api.get('/api/auth/me'),
};

// Symptoms API
export const symptomsAPI = {
  create: (symptomData) => api.post('/api/symptoms', symptomData),
  getMyHistory: () => api.get('/api/symptoms/my-history'),
};

// Analytics API
export const analyticsAPI = {
  getMyAnalytics: () => api.get('/api/analytics/my-analytics'),
};

// Health API
export const healthAPI = {
  check: () => api.get('/api/health'),
};

/**
 * Extract a user-friendly error message from an Axios/API error without
 * exposing stack traces or raw validation objects.
 */
export const getApiErrorMessage = (
  error,
  fallbackMessage = 'An unexpected error occurred. Please try again.'
) => {
  if (!error) {
    return fallbackMessage;
  }

  if (error.code === 'ECONNABORTED') {
    return 'The request timed out. Please try again.';
  }

  // Network error (server unreachable, CORS failure, or offline)
  if (!error.response) {
    if (error.request || error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      return 'Unable to connect to the server. Please check your connection and try again.';
    }
    return fallbackMessage;
  }

  const { status, data } = error.response;

  if (status >= 500) {
    return 'A server error occurred. Please try again later.';
  }

  if (status === 403) {
    return typeof data?.detail === 'string' && data.detail.trim()
      ? data.detail
      : 'You do not have permission to perform this action.';
  }

  const detail = data?.detail;

  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item.msg === 'string') {
          return item.msg.replace(/^Value error,\s*/i, '');
        }
        return null;
      })
      .filter(Boolean);

    if (messages.length > 0) {
      return messages.join(' ');
    }
  }

  if (status === 401) {
    return 'Authentication failed or your session has expired. Please sign in again.';
  }

  if (status === 400 || status === 422) {
    return 'Invalid input provided. Please check your entries and try again.';
  }

  return fallbackMessage;
};

export default api;
