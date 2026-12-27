import { apiRequest } from './api';

export function getProfile(token) {
  return apiRequest('/api/profile/', {
    token,
  });
}

export function saveProfile(data, token) {
  return apiRequest('/api/profile/', {
    method: 'PUT',
    body: data,
    token,
  });
}