// Password recovery and email confirmation use a different, single-purpose token.
const purposeLink = /^\/(?:forgot-password|reset-password|set-password|verify-email)(?:\/|$)/i;
const sessionKeys = ['token', 'accessToken', 'access_token', 'jwt'];
const refreshKeys = ['refreshToken', 'refresh_token'];

export function splitSessionQuery({ pathname, search, hash = '' }) {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const keys = purposeLink.test(pathname) ? sessionKeys.slice(1) : sessionKeys;
  const sensitive = [...keys, ...refreshKeys];
  if (!sensitive.some(key => params.has(key))) return null;

  const token = keys.map(key => params.get(key)).find(Boolean);
  sensitive.forEach(key => params.delete(key));
  const remaining = params.toString();
  return {
    token,
    destination: {
      pathname: pathname === '/' && token ? '/accounts/dashboard' : pathname,
      search: remaining ? '?' + remaining : '',
      hash,
    },
  };
}

// The caller must replace the history entry even if cookie access is blocked.
export function consumeSessionQuery(query, acceptToken, replace) {
  try {
    if (query.token) acceptToken(query.token);
  } finally {
    replace(query.destination);
  }
}

// Keep legacy token-only SSO responses separate from the navigable URL.
export function parseCallbackRedirect(redirectUrl) {
  let url;
  try {
    // Accept absolute, host-prefixed and root-relative responses.
    const relative = /^(?:\/|https?:|(?:erp\/)?(?:accounts?|auth)\/callback)/i.test(redirectUrl);
    url = new URL(relative ? redirectUrl : 'https://' + redirectUrl, 'https://erp.invalid');
  } catch {
    url = new URL('/auth/callback', 'https://erp.invalid');
    const start = redirectUrl.indexOf('?');
    if (start >= 0) url.search = redirectUrl.slice(start);
  }
  const path = url.pathname.replace(/^(\/erp)+(?=\/|$)/i, '') || '/';
  const pathname = path.startsWith('/api/') || path.startsWith('//') ? '/auth/callback' : path;
  const target = { pathname, search: url.search, hash: url.hash };
  const query = splitSessionQuery(target);
  const clean = query?.destination ?? target;
  return { path: clean.pathname + clean.search + clean.hash, token: query?.token };
}

export function callbackDestination(redirectUrl) {
  return parseCallbackRedirect(redirectUrl).path;
}
