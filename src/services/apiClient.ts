import axios from 'axios';
import { mockApiAdapter } from '../mocks/mockApiEngine';

/**
 * WELCOME CRM Standalone UI Client
 * Uses in-browser localStorage mock cache store + custom Axios adapter (no backend DB required)
 */
export const apiClient = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
  adapter: mockApiAdapter,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Request interceptor: inject mock JWT token from localStorage
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('welcome_crm_auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: standard handling and 401 session expiry hook
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      if (!isLoginRequest) {
        console.warn('Authentication token expired or rejected.');
      }
    }
    return Promise.reject(error);
  }
);
