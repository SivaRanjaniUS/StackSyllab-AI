import { apiRequest } from './api';

const BASE_URL = import.meta.env.VITE_API_BASE_URL;


export function getDocuments(token) {

  return apiRequest('/api/documents/', {
    token,
  });

}


export async function uploadDocument(file, token) {

  const formData = new FormData();

  formData.append('file', file);

  const response = await fetch(
    `${BASE_URL}/api/documents/upload`,
    {
      method: 'POST',

      headers: {
        Authorization: `Bearer ${token}`,
      },

      body: formData,
    }
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {

    const message = Array.isArray(data?.detail)
      ? data.detail.map(item => item.msg).join('. ')
      : data?.detail || 'Unable to upload your document.';

    const error = new Error(message);

    error.status = response.status;

    throw error;

  }

  return data;

}


export async function getDocumentFile(documentId, token) {

  const response = await fetch(
    `${BASE_URL}/api/documents/${documentId}/file`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {

    const data = await response.json().catch(() => null);

    const error = new Error(
      data?.detail || 'Unable to open this document.'
    );

    error.status = response.status;

    throw error;

  }

  return response.blob();

}


export function deleteDocument(documentId, token) {

  return apiRequest(
    `/api/documents/${documentId}`,
    {
      method: 'DELETE',
      token,
    }
  );

}

export function indexDocument(documentId, token) {

  return apiRequest(
    `/api/documents/${documentId}/index`,
    {
      method: 'POST',
      token,
    }
  );

}