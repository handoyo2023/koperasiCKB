import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'ckb2026_member_auth_token';

export async function getStoredAuthToken() {
  return (await SecureStore.getItemAsync(AUTH_TOKEN_KEY)) || '';
}

export async function saveStoredAuthToken(token) {
  await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
}

export async function removeStoredAuthToken() {
  await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
}
