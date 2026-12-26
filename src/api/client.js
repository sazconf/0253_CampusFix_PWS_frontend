const DEFAULT_BASE = 'https://0253campusfixpws.vercel.app/api/v1';
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE).replace(/\/+$/, '');
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1$/, '');

const STORAGE_KEYS = {
  accessToken: 'cf_access_token',
  refreshToken: 'cf_refresh_token',
  user: 'cf_user',
};

export function getStoredAuth() {
  try {
    return {
      accessToken: localStorage.getItem(STORAGE_KEYS.accessToken) || '',
      refreshToken: localStorage.getItem(STORAGE_KEYS.refreshToken) || '',
      user: JSON.parse(localStorage.getItem(STORAGE_KEYS.user) || 'null'),
    };
  } catch {
    return { accessToken: '', refreshToken: '', user: null };
  }
}

export function setStoredAuth({ accessToken, refreshToken, user }) {
  if (accessToken) localStorage.setItem(STORAGE_KEYS.accessToken, accessToken);
  if (refreshToken) localStorage.setItem(STORAGE_KEYS.refreshToken, refreshToken);
  if (user) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
}

export function clearStoredAuth() {
  localStorage.removeItem(STORAGE_KEYS.accessToken);
  localStorage.removeItem(STORAGE_KEYS.refreshToken);
  localStorage.removeItem(STORAGE_KEYS.user);
}

let refreshPromise = null;

async function refreshTokens() {
  const { refreshToken } = getStoredAuth();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) {
          clearStoredAuth();
          return null;
        }
        const json = await res.json();
        if (json?.success && json?.data?.access_token) {
          setStoredAuth({
            accessToken: json.data.access_token,
            refreshToken: json.data.refresh_token,
            user: json.data.user,
          });
          return json.data.access_token;
        }
        clearStoredAuth();
        return null;
      })
      .catch(() => {
        clearStoredAuth();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export class ApiError extends Error {
  constructor(status, message, errors = null) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export async function apiRequest(path, { method = 'GET', body, isForm = false, auth = true, retry = true } = {}) {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = {};
  if (!isForm && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const { accessToken } = getStoredAuth();
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });

  if (res.status === 401 && auth && retry && path !== '/auth/refresh' && path !== '/auth/login') {
    const newToken = await refreshTokens();
    if (newToken) {
      return apiRequest(path, { method, body, isForm, auth, retry: false });
    }
    window.dispatchEvent(new Event('campusfix:auth-expired'));
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(res.status, data?.message || `Request failed (${res.status})`, data?.errors || null);
  }

  return data;
}

export async function fetchAuthBlobUrl(relativePhotoPath) {
  const fullUrl = relativePhotoPath.startsWith('http')
    ? relativePhotoPath
    : `${API_ORIGIN}${relativePhotoPath.startsWith('/') ? '' : '/'}${relativePhotoPath}`;

  const { accessToken } = getStoredAuth();
  const res = await fetch(fullUrl, {
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  });

  if (!res.ok) {
    throw new Error('Failed to load image');
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export function formatErrorMessage(err) {
  if (!err) return 'Something went wrong.';
  if (err.errors && typeof err.errors === 'object') {
    const firstKey = Object.keys(err.errors)[0];
    const firstList = err.errors[firstKey];
    if (Array.isArray(firstList) && firstList[0]) return `${firstKey}: ${firstList[0]}`;
  }
  return err.message || 'Something went wrong.';
}
