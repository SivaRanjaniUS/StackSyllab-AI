import { apiRequest } from './api';

export function getDashboardSummary(token) {
  return apiRequest('/api/dashboard/summary', {
    token,
  });
}