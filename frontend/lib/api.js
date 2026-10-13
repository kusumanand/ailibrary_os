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

export function isDemoTenantAdmin(user) {
  if (!user) return false;
  const role = (user.role || '').toLowerCase().trim();
  const email = (user.email || '').toLowerCase().trim();
  if (role !== 'tenant_admin') return false;
  const DEMO_EMAILS = [
    'admin.standard@demo-library.com',
    'admin.basic@demo-library.com',
    'admin.premium@demo-library.com'
  ];
  if (DEMO_EMAILS.includes(email)) return true;
  if (email.endsWith('@demo-library.com') && (email.startsWith('admin.') || email.startsWith('admin@'))) return true;
  return false;
}

export function saveAuth(user, tokens) {
  if (typeof window !== 'undefined') {
    const previousUser = getStoredUser();
    const previousTenantId = previousUser?.tenant_id || previousUser?.tenantId;
    const newTenantId = user?.tenant_id || user?.tenantId;
    if (previousTenantId && newTenantId && previousTenantId !== newTenantId) {
      currentActiveBranchId = '';
      localStorage.removeItem('ailibrary_active_branch');
      localStorage.removeItem(`ailibrary_active_branch_${previousTenantId}`);
    }
  }
  const data = JSON.stringify({ user, tokens });
  localStorage.setItem('libraricore_auth', data);
  localStorage.setItem('ailibrary_auth', data);
  if (user?.branch_id || user?.branchId) {
    currentActiveBranchId = user.branch_id || user.branchId;
  }
}

export function clearAuth() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('libraricore_auth');
    localStorage.removeItem('ailibrary_auth');
    localStorage.removeItem('ailibrary_active_branch');
  }
  currentActiveBranchId = '';
}

let refreshPromise = null;

async function refreshAuthTokens() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const auth = getAuth();
    const refreshToken = auth?.tokens?.refreshToken;
    if (!refreshToken) {
      const error = new Error('No refresh token available');
      error.status = 401;
      throw error;
    }

    let refreshRes;
    try {
      refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(10000) : undefined
      });
    } catch (netErr) {
      // Network failure during refresh should not destroy local session immediately
      const error = new Error('Unable to connect to refresh authentication.');
      error.status = 0;
      error.code = 'NETWORK_ERROR';
      throw error;
    }

    let refreshBody = null;
    try {
      refreshBody = await refreshRes.json();
    } catch {
      refreshBody = null;
    }

    if (!refreshRes.ok || !refreshBody?.tokens?.accessToken) {
      const errMsg = refreshBody?.error || `Token refresh failed with status ${refreshRes.status}`;
      // Only clear auth on unambiguous 401/403 authorization failures
      if (refreshRes.status === 401 || refreshRes.status === 403) {
        handleAuthFailure('Your session has expired. Please log in again.');
      }
      const error = new Error(errMsg);
      error.status = refreshRes.status;
      throw error;
    }

    saveAuth(refreshBody.user || auth.user, refreshBody.tokens);
    return refreshBody.tokens;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

function handleAuthFailure(reason = 'Your session has expired. Please log in again.') {
  clearAuth();
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    window.location.href = `/login?message=${encodeURIComponent(reason)}`;
  }
}

let currentActiveBranchId = '';

export function setActiveBranchHeader(branchId) {
  currentActiveBranchId = branchId || '';
}

export function getActiveBranchHeader() {
  if (typeof window !== 'undefined') {
    const user = getStoredUser();
    if (user?.role === 'member' || ['librarian', 'assistant_librarian'].includes(user?.role)) {
      const assigned = user.branch_id || user.branchId || '';
      if (assigned) return assigned;
    }
    if (currentActiveBranchId) return currentActiveBranchId === 'all' ? '' : currentActiveBranchId;
    const tenantId = user?.tenant_id || user?.tenantId;
    if (tenantId) {
      const stored = localStorage.getItem(`ailibrary_active_branch_${tenantId}`) || '';
      return (stored && stored !== 'all') ? stored : '';
    }
    return '';
  }
  return currentActiveBranchId === 'all' ? '' : currentActiveBranchId;
}

const inFlightGetRequests = new Map();
const clientGetCache = new Map();
const STATIC_CACHE_TTL_MS = 20 * 1000; // 20s TTL for GET metadata

export function clearApiCache(pathPrefix = null) {
  if (!pathPrefix) {
    clientGetCache.clear();
  } else {
    for (const key of clientGetCache.keys()) {
      if (key.includes(pathPrefix)) {
        clientGetCache.delete(key);
      }
    }
  }
}

async function request(path, options = {}, retry = true) {
  const token = getAuthToken();
  const activeBranchId = getActiveBranchHeader();
  const method = (options.method || 'GET').toUpperCase();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  // Invalidate cache on mutations
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    clientGetCache.clear();
  }

  // Deduplicate and cache GET requests
  const cacheKey = `${method}:${normalizedPath}:${activeBranchId || 'all'}:${token ? token.slice(-12) : 'guest'}`;

  if (method === 'GET' && !options.noCache) {
    const cached = clientGetCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < (options.cacheTtlMs || STATIC_CACHE_TTL_MS))) {
      return cached.data;
    }

    if (inFlightGetRequests.has(cacheKey)) {
      return inFlightGetRequests.get(cacheKey);
    }
  }

  const execute = async () => {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const isGlobalOrDiscovery = 
      normalizedPath.startsWith('/branches') ||
      normalizedPath.startsWith('/tenant') ||
      normalizedPath.startsWith('/tenants') ||
      normalizedPath.startsWith('/auth') ||
      normalizedPath.startsWith('/public') ||
      normalizedPath.startsWith('/health') ||
      normalizedPath.startsWith('/ready');

    if (activeBranchId && activeBranchId !== 'all' && !isGlobalOrDiscovery) {
      headers['X-Branch-Id'] = activeBranchId;
    }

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
        const timeoutErr = new Error('The request timed out. The server took too long to respond. Please check your network connection or verify the backend is running.');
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
        const netErr = new Error('Unable to connect to the library server. Please check if the backend is running.');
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

    // Trigger token refresh on 401 Unauthorized for protected endpoints
    if (res.status === 401 && retry && !isAuthEndpoint) {
      const currentToken = getAuthToken();

      // Check if another concurrent request already refreshed the token in storage
      if (currentToken && token && currentToken !== token) {
        return request(path, options, false);
      }

      const auth = getAuth();
      if (auth?.tokens?.refreshToken) {
        try {
          await refreshAuthTokens();
          return request(path, options, false);
        } catch (refreshErr) {
          throw refreshErr;
        }
      }
    }

    // Self-healing recovery for stale, deleted, or cross-tenant branch selection
    if (res.status === 403 && retry && (body?.code === 'FORBIDDEN_BRANCH_ACCESS' || body?.error?.includes('branch does not exist') || body?.message?.includes('branch does not exist'))) {
      console.warn('Stale or cross-tenant branch access rejected. Automatically resetting branch context to all branches and retrying...');
      setActiveBranchHeader('');
      if (typeof window !== 'undefined') {
        const user = getStoredUser();
        const tenantId = user?.tenant_id || user?.tenantId;
        if (tenantId) localStorage.removeItem(`ailibrary_active_branch_${tenantId}`);
        localStorage.removeItem('ailibrary_active_branch');
      }
      let retryPath = path;
      if (retryPath.includes('branchId=')) {
        retryPath = retryPath.replace(/[?&]branchId=[^&]*/, '');
        if (retryPath.includes('?&')) retryPath = retryPath.replace('?&', '?');
        if (retryPath.endsWith('?') || retryPath.endsWith('&')) retryPath = retryPath.slice(0, -1);
      }
      return request(retryPath, options, false);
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
          message = 'The library server encountered an error. Please try again shortly.';
        } else {
          message = `Request failed with status ${res.status}`;
        }
      }
      if (body?.details) {
        if (typeof body.details === 'object' && Object.keys(body.details).length > 0) {
          const detailMsgs = Object.entries(body.details)
            .map(([field, errs]) => `${field}: ${Array.isArray(errs) ? errs.join(', ') : errs}`)
            .join('; ');
          if (detailMsgs && !message.includes(detailMsgs)) {
            message = `${message} (${detailMsgs})`;
          }
        } else if (typeof body.details === 'string') {
          if (!message.includes(body.details)) {
            message = `${message}: ${body.details}`;
          }
        }
      }
      const error = new Error(message);
      error.status = res.status;
      error.code = body?.code;
      error.details = body?.details;
      error.userId = body?.userId;
      error.tenantId = body?.tenantId;
      error.subdomain = body?.subdomain;
      throw error;
    }

    if (method === 'GET' && !options.noCache) {
      clientGetCache.set(cacheKey, { data: body, timestamp: Date.now() });
    }

    return body;
  };

  if (method === 'GET' && !options.noCache) {
    const promise = execute().finally(() => {
      inFlightGetRequests.delete(cacheKey);
    });
    inFlightGetRequests.set(cacheKey, promise);
    return promise;
  }

  return execute();
}

export const api = {
  get: (path, opts = {}) => request(path, { ...opts, method: 'GET' }),
  post: (path, data, opts = {}) => request(path, { ...opts, method: 'POST', body: JSON.stringify(data) }),
  put: (path, data, opts = {}) => request(path, { ...opts, method: 'PUT', body: JSON.stringify(data) }),
  patch: (path, data, opts = {}) => request(path, { ...opts, method: 'PATCH', body: JSON.stringify(data) }),
  delete: (path, data, opts = {}) => request(path, { ...opts, method: 'DELETE', body: data ? JSON.stringify(data) : undefined }),
  del: (path, data, opts = {}) => request(path, { ...opts, method: 'DELETE', body: data ? JSON.stringify(data) : undefined }),
  clearCache: clearApiCache
};

export async function downloadCsv(path, filename = `export_${Date.now()}.csv`) {
  const token = getAuthToken();
  const activeBranchId = getActiveBranchHeader();
  const fullUrl = path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (activeBranchId && activeBranchId !== 'all') headers['X-Branch-Id'] = activeBranchId;

  const res = await fetch(fullUrl, { headers });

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
    } catch {
      // ignore — we clear local state regardless
    }
  }
  clearAuth();
}