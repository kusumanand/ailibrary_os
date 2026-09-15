// Lightweight API client for talking to the real backend.
// Reads the JWT stored at login and attaches it to every request.
// Supports automatic token refresh when the access token expires.

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const API_BASE_URL = rawApiUrl.replace(/\/+$/, '');

function getAuth() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('libraricore_auth') || localStorage.getItem('ailibrary_auth');
  return raw ? JSON.parse(raw) : null;
}

export function getStoredUser() {
  const auth = getAuth();
  return auth ? auth.user : null;
}

export function getAuthToken() {
  const auth = getAuth();
  return auth?.tokens?.accessToken || auth?.token || auth?.accessToken || '';
}

export function saveAuth(user, tokens) {
  const data = JSON.stringify({ user, tokens });
  localStorage.setItem('libraricore_auth', data);
  localStorage.setItem('ailibrary_auth', data);
}

export function clearAuth() {
  localStorage.removeItem('libraricore_auth');
  localStorage.removeItem('ailibrary_auth');
}

let isRefreshing = false;
let refreshSubscribers = [];

function onRefreshed(newTokens) {
  refreshSubscribers.forEach((callback) => callback(newTokens));
  refreshSubscribers = [];
}

function onRefreshFailed() {
  refreshSubscribers.forEach((callback) => callback(null));
  refreshSubscribers = [];
}

function handleAuthFailure(reason = 'Your session has expired. Please log in again.') {
  clearAuth();
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    window.location.href = `/login?message=${encodeURIComponent(reason)}`;
  }
}

async function request(path, options = {}, retry = true) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const isAuthEndpoint = normalizedPath.startsWith('/auth/login') || normalizedPath.startsWith('/auth/refresh') || normalizedPath.startsWith('/auth/register');
  const timeoutMs = options.timeoutMs || (isAuthEndpoint ? 15000 : 30000);
  const timeoutSignal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(timeoutMs) : undefined;
  const signal = options.signal || timeoutSignal;

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${normalizedPath}`, { ...options, headers, signal });
  } catch (err) {
    if (
      err.name === 'TimeoutError' ||
      err.name === 'AbortError' ||
      err.message?.toLowerCase().includes('timed out') ||
      err.message?.toLowerCase().includes('timeout') ||
      err.message?.toLowerCase().includes('aborted')
    ) {
      const timeoutErr = new Error('The request timed out. The server took too long to respond. Please check your network connection or verify the backend service is running.');
      timeoutErr.status = 408;
      timeoutErr.code = 'TIMEOUT';
      throw timeoutErr;
    }
    if (
      err.name === 'TypeError' ||
      err.message?.includes('fetch') ||
      err.message?.includes('NetworkError') ||
      err.message?.includes('Failed to fetch') ||
      err.message?.includes('Network request failed')
    ) {
      const netErr = new Error('Unable to connect to the platform server. Please check if the backend is running.');
      netErr.status = 0;
      netErr.code = 'NETWORK_ERROR';
      throw netErr;
    }
    throw err;
  }

  const contentType = res.headers.get('content-type') || '';
  let body = null;
  if (contentType.includes('application/json')) {
    try {
      body = await res.json();
    } catch {
      body = null;
    }
  } else {
    try {
      const text = await res.text();
      if (text) body = { error: text };
    } catch {
      body = null;
    }
  }

  // Never attempt token refresh on login or refresh endpoints themselves
  const auth = getAuth();

  // Trigger refresh on 401 Unauthorized
  if (res.status === 401 && retry && !isAuthEndpoint && auth?.tokens?.refreshToken) {
    if (isRefreshing) {
      // Queue concurrent 401 requests until single refresh completes
      const newTokens = await new Promise((resolve) => {
        refreshSubscribers.push(resolve);
      });
      if (newTokens) {
        return request(path, options, false);
      } else {
        const error = new Error('Session expired. Please log in again.');
        error.status = 401;
        throw error;
      }
    }

    isRefreshing = true;

    try {
      const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: auth.tokens.refreshToken }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined
      });
      const refreshBody = await refreshRes.json();

      if (refreshRes.ok && refreshBody.tokens) {
        saveAuth(refreshBody.user, refreshBody.tokens);
        isRefreshing = false;
        onRefreshed(refreshBody.tokens);
        return request(path, options, false);
      } else {
        isRefreshing = false;
        onRefreshFailed();
        handleAuthFailure('Session expired. Please log in again.');
        const error = new Error(refreshBody?.error || 'Session expired. Please log in again.');
        error.status = 401;
        throw error;
      }
    } catch (e) {
      isRefreshing = false;
      onRefreshFailed();
      handleAuthFailure('Session expired. Please log in again.');
      throw e;
    }
  }

  if (!res.ok) {
    let message = body?.error || body?.message;
    if (!message) {
      if (res.status === 401) {
        message = 'Invalid email or password.';
      } else if (res.status === 403) {
        message = 'Access denied. You do not have permission to access this resource.';
      } else if (res.status === 404) {
        message = 'The requested resource was not found.';
      } else if (res.status === 429) {
        message = 'Too many requests. Please wait a moment and try again.';
      } else if (res.status >= 500) {
        message = 'The platform server encountered an error. Please try again shortly.';
      } else {
        message = `Request failed with status ${res.status}`;
      }
    }
    const error = new Error(message);
    error.status = res.status;
    error.code = body?.code;
    throw error;
  }

  return body;
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, data) => request(path, { method: 'POST', body: JSON.stringify(data) }),
  put: (path, data) => request(path, { method: 'PUT', body: JSON.stringify(data) }),
  patch: (path, data) => request(path, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (path, data) => request(path, { method: 'DELETE', body: data ? JSON.stringify(data) : undefined }),
  del: (path, data) => request(path, { method: 'DELETE', body: data ? JSON.stringify(data) : undefined })
};

export async function downloadCsv(path, filename = `export_${Date.now()}.csv`) {
  const token = getAuthToken();
  const fullUrl = path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  const res = await fetch(fullUrl, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let errMsg = `Export failed (HTTP ${res.status})`;
    try {
      const json = JSON.parse(text);
      if (json.error) errMsg = json.error;
    } catch {}
    throw new Error(errMsg);
  }

  const blob = await res.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(blobUrl);
}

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