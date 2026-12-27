import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import ThemeProvider from './context/ThemeProvider';
import ToastProvider from './context/ToastProvider';
import AuthProvider from './context/AuthProvider';

import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>

    <BrowserRouter>

      <ThemeProvider>

        <ToastProvider>

          <AuthProvider>
            <App />
          </AuthProvider>

        </ToastProvider>

      </ThemeProvider>

    </BrowserRouter>

  </StrictMode>
);