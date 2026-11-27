import { initData } from './telegram.js';

const DEV_USER = 'local-tester';

export class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function buildHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const auth = initData();
  if (auth) headers['X-Telegram-Init-Data'] = auth;
  else headers['X-Dev-User'] = DEV_USER;
  return headers;
}

async function request(path, { method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: buildHeaders(),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Network error. Check your connection and try again.', 0, 'network');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : 'Server error';
    throw new ApiError(detail, response.status, data.code);
  }
  return data;
}

export const api = {
  me: () => request('/api/me'),
  referralLink: () => request('/api/referral-link'),
  startMining: () => request('/api/start-mining', { method: 'POST', body: {} }),
  claim: () => request('/api/claim', { method: 'POST', body: {} }),
};
