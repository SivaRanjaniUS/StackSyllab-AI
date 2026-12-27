const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export async function apiRequest(
  endpoint,
  { method = 'GET', body, token } = {}
) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body !== undefined
      ? JSON.stringify(body)
      : undefined,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(data?.detail)
      ? data.detail.map(item => item.msg).join('. ')
      : data?.detail || 'Something went wrong. Please try again.';

    const error = new Error(message);
    error.status = response.status;

    throw error;
  }

  return data;
}