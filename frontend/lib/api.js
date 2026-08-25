// Lightweight API client for talking to the real backend.
// Reads the JWT stored at login and attaches it to every request.
// Supports automatic token refresh when the access token expires.

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

function getAuth() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('ailibrary_auth');
  return raw ? JSON.parse(raw) : null;
}

export function getStoredUser() {
  const auth = getAuth();
  return auth ? auth.user : null;
}

export function saveAuth(user, tokens) {
  localStorage.setItem('ailibrary_auth', JSON.stringify({ user, tokens }));
}

export function clearAuth() {
  localStorage.removeItem('ailibrary_auth');
}

async function request(path, options = {}, retry = true) {
  const auth = getAuth();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (auth?.tokens?.accessToken) {
    headers['Authorization'] = `Bearer ${auth.tokens.accessToken}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  const body = contentType.includes('application/json') ? await res.json() : null;

  // If the access token expired, try to refresh it once and retry the request
  if (res.status === 403 && retry && auth?.tokens?.refreshToken) {
    try {
      const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: auth.tokens.refreshToken })
      });
      const refreshBody = await refreshRes.json();
      if (refreshRes.ok && refreshBody.tokens) {
        saveAuth(refreshBody.user, refreshBody.tokens);
        return request(path, options, false);
      }
    } catch (e) {
      // fall through to error below
    }
  }

  if (!res.ok) {
    const message = body?.error || `Request failed with status ${res.status}`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return body;
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, data) => request(path, { method: 'POST', body: JSON.stringify(data) }),
  put: (path, data) => request(path, { method: 'PUT', body: JSON.stringify(data) }),
  patch: (path, data) => request(path, { method: 'PATCH', body: JSON.stringify(data) }),
  del: (path) => request(path, { method: 'DELETE' })
};

export async function logout() {
  const auth = getAuth();
  if (auth?.tokens?.refreshToken) {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: auth.tokens.refreshToken })
      });
    } catch (e) {
      // ignore — we clear local state regardless
    }
  }
  clearAuth();
}