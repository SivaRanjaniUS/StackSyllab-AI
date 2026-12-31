import { apiRequest } from './api';


export function getAccountDetails(token) {
  return apiRequest('/api/auth/me', {
    token,
  });
}


export function updateAccountDetails(data, token) {
  return apiRequest('/api/auth/me', {
    method: 'PATCH',
    body: data,
    token,
  });
}


export function changePassword(data, token) {
  return apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: data,
    token,
  });
}