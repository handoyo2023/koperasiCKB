import { Platform } from 'react-native';

const defaultApiBaseUrl = Platform.select({
  android: 'http://10.0.2.2:8000/api',
  default: 'http://127.0.0.1:8000/api',
});

export const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || defaultApiBaseUrl;
