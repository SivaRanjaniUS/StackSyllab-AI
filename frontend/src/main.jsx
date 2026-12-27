import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import ToastProvider from './context/ToastProvider';
import './index.css';
import App from './App.jsx';
import ThemeProvider from './context/ThemeProvider';

createRoot(document.getElementById('root')).render(
  <StrictMode>
  <ThemeProvider>
    <ToastProvider>
      <App />
    </ToastProvider>
  </ThemeProvider>
</StrictMode>
);