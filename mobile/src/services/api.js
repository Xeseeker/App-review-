import axios from 'axios';
import { resolveApiBaseUrl } from '../config/apiConfig';
const buildProfile = process.env.EXPO_PUBLIC_APP_BUILD_PROFILE || (__DEV__ ? 'development' : 'production');
const resolvedBaseURL = resolveApiBaseUrl(process.env.EXPO_PUBLIC_API_BASE_URL, buildProfile);
const diagnosticsEnabled = process.env.EXPO_PUBLIC_API_DIAGNOSTICS === 'true';
const api = axios.create({ baseURL: resolvedBaseURL, timeout: 12000 });

function describeRequest(config = {}) {
  return {
    method: (config.method || 'get').toUpperCase(),
    endpoint: `${config.baseURL || resolvedBaseURL}${config.url || ''}`,
  };
}

if (diagnosticsEnabled) {
  console.info('[Appora API] base URL:', resolvedBaseURL);

  api.interceptors.request.use((config) => {
    console.info('[Appora API] request:', describeRequest(config));
    return config;
  });

  api.interceptors.response.use(
    (response) => {
      console.info('[Appora API] response:', {
        ...describeRequest(response.config),
        status: response.status,
      });
      return response;
    },
    (error) => {
      console.error('[Appora API] request failed:', {
        ...describeRequest(error.config),
        status: error.response?.status ?? null,
        code: error.code ?? null,
        message: error.message || String(error),
        responseMessage: error.response?.data?.error?.message ?? null,
      });
      return Promise.reject(error);
    },
  );
}

export const apiMessage = (error) => error.response?.data?.error?.message || (error.code === 'ECONNABORTED' ? 'The request timed out. Check your connection and try again.' : 'Unable to reach Appora. Check your internet connection and try again.');
export const getApps = (params) => api.get('/apps', { params }).then((response) => response.data);
export const getRecentApps = () => api.get('/apps', { params: { page: 1, limit: 10, sort: 'newest' } }).then((response) => response.data.data);
export const searchByCode = (code) => api.get('/apps/search', { params: { code: code.trim().toUpperCase() } }).then((response) => response.data.data);
export const getApp = (id) => api.get(`/apps/${id}`).then((response) => response.data.data);
export const getCategories = () => api.get('/categories').then((response) => response.data.data);
export const getContent = (type, params = {}) => api.get('/content', { params: { ...params, ...(type ? { type } : {}) } }).then((response) => response.data);
export const getContentItem = (id, params = {}) => api.get(`/content/${id}`, { params }).then((response) => response.data.data);
export const recordEvent = (id, event_type) => api.post(`/apps/${id}/events`, { event_type }).catch(() => undefined);
export default api;
