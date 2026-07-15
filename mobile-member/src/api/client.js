import { apiBaseUrl } from '../config/appConfig';

async function readJsonSafe(response) {
  const text = await response.text();
  if (!text) {
    return {};
  }

  try {
    return JSON.parse(text);
  } catch (_error) {
    return { message: text };
  }
}

export async function apiRequest(path, options = {}) {
  const hasJsonBody = options.body && !(options.body instanceof FormData);
  const headers = {
    Accept: 'application/json',
    ...(hasJsonBody ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body,
  });

  const payload = await readJsonSafe(response);

  if (!response.ok) {
    throw new Error(payload.message || 'Request ke server gagal diproses.');
  }

  return payload;
}
