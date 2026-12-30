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

export function submitQuizAttempt(quizId, data, token) {
  return apiRequest(`/api/quizzes/${quizId}/attempts`, {
    method: 'POST',
    body: data,
    token,
  });
}

export function getQuizAttempt(attemptId, token) {
  return apiRequest(`/api/quizzes/attempts/${attemptId}`, {
    token,
  });
}

export function getQuizAttemptHistory(quizId, token) {
  return apiRequest(`/api/quizzes/${quizId}/attempts`, {
    token,
  });
}