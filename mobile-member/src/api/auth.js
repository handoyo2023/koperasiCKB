import { apiRequest } from './client';

export async function loginWithEmail({ email, password }) {
  const payload = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  if (!payload.token || !payload.user) {
    throw new Error('Response login tidak lengkap.');
  }

  return payload;
}

export async function readCurrentUser(token) {
  const payload = await apiRequest('/auth/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!payload.data) {
    throw new Error('Data user tidak ditemukan dari endpoint me.');
  }

  return payload.data;
}

export async function logoutSession(token) {
  return apiRequest('/auth/logout', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
