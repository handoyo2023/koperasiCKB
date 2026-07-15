import { apiRequest } from './client';

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

export function getMemberDashboardSummary(token) {
  return apiRequest('/member/dashboard-summary', {
    headers: authHeaders(token),
  });
}

export function getMemberSavingsAccounts(token) {
  return apiRequest('/savings/accounts', {
    headers: authHeaders(token),
  });
}

export function getMemberSavingsLedger(token, params = {}) {
  const query = new URLSearchParams();
  if (params.from) query.set('from', params.from);
  if (params.to) query.set('to', params.to);
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return apiRequest(`/savings/ledger${suffix}`, {
    headers: authHeaders(token),
  });
}

export function getMemberLoanTypes(token) {
  return apiRequest('/loan-types', {
    headers: authHeaders(token),
  });
}

export function getMemberLoanSettings(token) {
  return apiRequest('/loan-settings', {
    headers: authHeaders(token),
  });
}

export function getMemberLoanApplications(token) {
  return apiRequest('/loan-applications', {
    headers: authHeaders(token),
  });
}

export function getMemberLoans(token) {
  return apiRequest('/loans', {
    headers: authHeaders(token),
  });
}

export function getMemberLoanSchedules(token) {
  return apiRequest('/loan-schedules', {
    headers: authHeaders(token),
  });
}

export function getMemberLoanPayments(token) {
  return apiRequest('/loan-payments', {
    headers: authHeaders(token),
  });
}

export function createMemberLoanApplication(token, payload) {
  return apiRequest('/loan-applications', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function getMemberOrders(token) {
  return apiRequest('/orders', {
    headers: authHeaders(token),
  });
}

export function uploadMemberOrderPaymentProof(token, orderId, asset) {
  const formData = new FormData();
  formData.append('image', {
    uri: asset.uri,
    name: asset.fileName || asset.name || `payment-proof-${Date.now()}.jpg`,
    type: asset.mimeType || asset.type || 'image/jpeg',
  });

  return apiRequest(`/orders/${orderId}/payment-proof`, {
    method: 'POST',
    headers: authHeaders(token),
    body: formData,
  });
}

export function cancelMemberOrder(token, orderId) {
  return apiRequest(`/orders/${orderId}/status`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({
      status: 'Batal',
      notes: 'Dibatalkan oleh anggota',
    }),
  });
}

export function getMemberNotifications(token) {
  return apiRequest('/notifications', {
    headers: authHeaders(token),
  });
}

export function markMemberNotificationRead(token, notificationId) {
  return apiRequest(`/notifications/${notificationId}/read`, {
    method: 'PUT',
    headers: authHeaders(token),
  });
}

export function markAllMemberNotificationsRead(token) {
  return apiRequest('/notifications/read-all', {
    method: 'POST',
    headers: authHeaders(token),
  });
}
