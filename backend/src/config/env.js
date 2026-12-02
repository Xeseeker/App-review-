const required = ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

function requireEnvironment() {
  const missing = required.filter((key) => !process.env[key] || process.env[key].includes('YOUR_'));
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Copy .env.example to .env and fill it in.`);
  }
  if (process.env.NODE_ENV === 'production') {
    if (!/^https:\/\//i.test(process.env.SUPABASE_URL)) throw new Error('SUPABASE_URL must use HTTPS in production.');
    const origins = (process.env.ADMIN_ORIGIN || '').split(',').map((origin) => origin.trim()).filter(Boolean);
    if (!origins.length || origins.some((origin) => !/^https:\/\//i.test(origin))) {
      throw new Error('Production requires ADMIN_ORIGIN to contain only the deployed admin HTTPS origin(s).');
    }
  }
}

module.exports = { requireEnvironment };
