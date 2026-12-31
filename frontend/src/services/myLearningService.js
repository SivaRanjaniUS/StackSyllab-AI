import { apiRequest } from './api';


// Retrieve all saved lessons.

export function getSavedLessons(token) {
  return apiRequest('/api/my-learning/lessons', {
    token,
  });
}


// Delete a saved lesson.

export function deleteSavedLesson(lessonId, token) {
  return apiRequest(
    `/api/my-learning/lessons/${lessonId}`,
    {
      method: 'DELETE',
      token,
    }
  );
}


// Retrieve saved quizzes and attempt summaries.

export function getSavedQuizzes(token) {
  return apiRequest('/api/my-learning/quizzes', {
    token,
  });
}


// Retrieve an existing quiz.

export function getSavedQuiz(quizId, token) {
  return apiRequest(`/api/quizzes/${quizId}`, {
    token,
  });
}


// Retrieve all attempts for a particular quiz.

export function getQuizAttemptHistory(quizId, token) {
  return apiRequest(
    `/api/quizzes/${quizId}/attempts`,
    {
      token,
    }
  );
}


// Retrieve an individual quiz attempt.

export function getSavedQuizAttempt(attemptId, token) {
  return apiRequest(
    `/api/quizzes/attempts/${attemptId}`,
    {
      token,
    }
  );
}