
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';

import ThemeProvider from './context/ThemeProvider';
import ToastProvider from './context/ToastProvider';
import AuthProvider from './context/AuthProvider';

import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>

    <BrowserRouter>

      <GoogleOAuthProvider
        clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}
      >

        <ThemeProvider>

          <ToastProvider>

            <AuthProvider>
              <App />
            </AuthProvider>

          </ToastProvider>

        </ThemeProvider>

      </GoogleOAuthProvider>

    </BrowserRouter>

  </StrictMode>
);
