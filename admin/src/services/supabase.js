import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (import.meta.env.PROD && (!url?.startsWith('https://') || !key)) {
  throw new Error('Admin production builds require the HTTPS Supabase URL and public publishable key.');
}
export const supabase = url && key ? createClient(url, key) : null;
