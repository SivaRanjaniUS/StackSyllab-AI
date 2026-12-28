import { apiRequest } from './api';


export function getLearningCatalog(token) {

  return apiRequest('/api/learning/catalog', {
    token,
  });

}


export function generateLesson(data, token) {

  return apiRequest('/api/learning/generate', {
    method: 'POST',
    token,
    body: data,
  });

}