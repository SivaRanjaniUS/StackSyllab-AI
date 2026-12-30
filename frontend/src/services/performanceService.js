import { apiRequest } from './api';

export function getAdaptiveDifficulty(
  subject,
  topic,
  token
) {
  const params = new URLSearchParams({
    subject,
    topic,
  });

  return apiRequest(
    `/api/performance/difficulty?${params.toString()}`,
    { token }
  );
}

export function getConceptPerformance(token, subject = '') {
  const params = new URLSearchParams();

  if (subject) {
    params.set('subject', subject);
  }

  const query = params.toString();

  return apiRequest(
    `/api/performance/concepts${query ? `?${query}` : ''}`,
    { token }
  );
}

export function getLearningRecommendations(
  token,
  subject = '',
  limit = 5
) {
  const params = new URLSearchParams({
    limit: String(limit),
  });

  if (subject) {
    params.set('subject', subject);
  }

  return apiRequest(
    `/api/performance/recommendations?${params.toString()}`,
    { token }
  );
}