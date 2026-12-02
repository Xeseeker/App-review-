const isPrivateIpv4 = (hostname) => {
  const parts = hostname.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return parts[0] === 10
    || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31)
    || (parts[0] === 192 && parts[1] === 168);
};

const isNonPublicIpv4 = (hostname) => {
  const parts = hostname.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  return isPrivateIpv4(hostname)
    || parts[0] === 0
    || parts[0] === 127
    || (parts[0] === 169 && parts[1] === 254)
    || (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127);
};

const isLocalHostname = (hostname) => {
  const normalized = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return normalized === 'localhost'
    || normalized === '::'
    || normalized === '::1'
    || normalized.startsWith('fc')
    || normalized.startsWith('fd')
    || normalized.startsWith('fe80:')
    || normalized.startsWith('::ffff:127.')
    || normalized.endsWith('.localhost')
    || normalized.endsWith('.local')
    || isNonPublicIpv4(normalized);
};

const parseApiUrl = (value, profile) => {
  if (!value) throw new Error(`${profile} builds require EXPO_PUBLIC_API_BASE_URL to be configured explicitly.`);

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('EXPO_PUBLIC_API_BASE_URL must be a valid absolute HTTP(S) URL.');
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('EXPO_PUBLIC_API_BASE_URL must use HTTP or HTTPS.');
  }
  return url;
};

const resolveApiBaseUrl = (value, profile) => {
  const url = parseApiUrl(value, profile);
  const local = isLocalHostname(url.hostname);

  if (profile === 'production') {
    if (url.protocol !== 'https:' || local) {
      throw new Error('A public HTTPS EXPO_PUBLIC_API_BASE_URL is required for production builds.');
    }
  } else if (profile === 'preview') {
    if (url.protocol === 'http:' && !isPrivateIpv4(url.hostname)) {
      throw new Error('Preview HTTP API URLs must use a private LAN IPv4 address; otherwise configure a public HTTPS URL.');
    }
    if (local && !isPrivateIpv4(url.hostname)) {
      throw new Error('Preview API URLs cannot use localhost; configure a reachable LAN address or public HTTPS URL.');
    }
  } else if (profile === 'development') {
    if (url.protocol === 'http:' && !local) {
      throw new Error('Development HTTP API URLs must use localhost or a private LAN address.');
    }
  } else {
    throw new Error(`Unsupported APP_BUILD_PROFILE: ${profile}`);
  }

  return value;
};

module.exports = { resolveApiBaseUrl };
