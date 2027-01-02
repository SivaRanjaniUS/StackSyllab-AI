
import { apiRequest } from './api';


export function registerUser(data) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: data,
  });
}


export function loginUser(data) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: data,
  });
}


export function getCurrentUser(token) {
  return apiRequest('/api/auth/me', {
    token,
  });
}


export function verifyEmail(data) {
  return apiRequest('/api/auth/verify-email', {
    method: 'POST',
    body: data,
  });
}


export function resendVerification(data) {
  return apiRequest('/api/auth/resend-verification', {
    method: 'POST',
    body: data,
  });
}


export function forgotPassword(data) {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: data,
  });
}


export function resetPassword(data) {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: data,
  });
}


export function loginWithGoogle(credential) {
  return apiRequest('/api/auth/google', {
    method: 'POST',
    body: {
      credential,
    },
  });
}


export function linkGoogleAccount(credential, password) {
  return apiRequest('/api/auth/google/link', {
    method: 'POST',
    body: {
      credential,
      password,
    },
  });
}
