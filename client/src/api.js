const BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'sweety_token';
const USER_KEY = 'sweety_user';

export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export function saveSession({ token, user }) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getSavedUser() {
  try {
    return getToken() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  const token = getToken();
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that the API is running.', 0);
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // An expired token on a normal request means we should send the user back to log in.
    if (res.status === 401 && token && !path.startsWith('/auth/')) onUnauthorized();
    throw new ApiError(data.error || 'Something went wrong. Please try again.', res.status, data.errors);
  }
  return data;
}

export const register = (body) => request('/auth/register', { method: 'POST', body });
export const login = (body) => request('/auth/login', { method: 'POST', body });

export function listReadings({ page = 1, limit = 10, date } = {}) {
  const params = new URLSearchParams({ page, limit });
  if (date) params.set('date', date);
  return request(`/readings?${params}`);
}
export const createReading = (body) => request('/readings', { method: 'POST', body });
export const updateReading = (id, body) => request(`/readings/${id}`, { method: 'PUT', body });
export const deleteReading = (id) => request(`/readings/${id}`, { method: 'DELETE' });

export async function getReports(date) {
  const q = `?date=${encodeURIComponent(date)}`;
  const [daily, monthToDate, monthly] = await Promise.all([
    request(`/reports/daily${q}`),
    request(`/reports/month-to-date${q}`),
    request(`/reports/monthly${q}`),
  ]);
  return { daily, monthToDate, monthly };
}
