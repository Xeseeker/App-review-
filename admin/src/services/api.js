import axios from 'axios';
import { supabase } from './supabase';
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://localhost:5000/api');
if (import.meta.env.PROD && (!apiBaseUrl.startsWith('https://') || /localhost|127\.0\.0\.1|192\.168\./i.test(apiBaseUrl))) {
  throw new Error('Admin production builds require VITE_API_BASE_URL to be a public HTTPS URL.');
}
const api = axios.create({ baseURL: apiBaseUrl });
api.interceptors.request.use(async (config) => { const { data } = await supabase?.auth.getSession() || {}; if (data?.session?.access_token) config.headers.Authorization = `Bearer ${data.session.access_token}`; return config; });
export const messageFrom = (error) => {
  const apiError = error.response?.data?.error;
  const issues = apiError?.details?.issues;
  if (apiError?.message === 'Validation failed.' && Array.isArray(issues) && issues.length) {
    const describePath = (path) => path.map((part) => typeof part === 'number' ? `[${part + 1}]` : String(part).replaceAll('_', ' ')).join('.').replaceAll('.[', '[');
    const messages = issues.map(({ path, message }) => `${describePath(path) || 'Form'}: ${message}`);
    return `Please check the following fields: ${messages.join(' ')}`;
  }
  return apiError?.message || 'Something went wrong. Please try again.';
};
export default api;
