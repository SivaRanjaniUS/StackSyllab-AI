import { apiRequest } from './api';

export function generateQuiz(data, token) {
  return apiRequest('/api/quizzes/generate', {
    method: 'POST',
    body: data,
    token,
  });
}

export function getQuiz(quizId, token) {
  return apiRequest(`/api/quizzes/${quizId}`, {
    token,
  });
}