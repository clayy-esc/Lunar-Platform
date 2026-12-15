import axios from 'axios';
import { shouldExpireSession } from './apiUnauthorizedPolicy';

const rawBaseUrl = (import.meta.env.VITE_API_URL || '/api').trim();
const normalizedBaseUrl = rawBaseUrl.startsWith('http')
  ? (rawBaseUrl.replace(/\/+$/, '').endsWith('/api')
      ? rawBaseUrl.replace(/\/+$/, '')
      : `${rawBaseUrl.replace(/\/+$/, '')}/api`)
  : (rawBaseUrl.startsWith('/') ? rawBaseUrl : `/${rawBaseUrl}`);

const api = axios.create({
  baseURL: normalizedBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (shouldExpireSession(error.response?.status, error.config?.url, error.response?.data?.error)) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.dispatchEvent(new Event('lunar:session-expired'));
    }
    return Promise.reject(error);
  }
);

export default api;
