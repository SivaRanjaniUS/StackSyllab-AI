import { useEffect, useState } from 'react';

import ThemeToggle from './components/common/ThemeToggle';
import BrandLogo from './components/common/BrandLogo';

import './App.css';

function App() {
  const [backendStatus, setBackendStatus] =
    useState('Connecting to backend...');

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_BASE_URL}/api/health`)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Connection failed');
        }

        return response.json();
      })
      .then((data) => {
        setBackendStatus(
          data.status === 'healthy'
            ? 'Backend connected successfully'
            : 'Backend unavailable'
        );
      })
      .catch(() => {
        setBackendStatus('Backend connection failed');
      });
  }, []);

  return (
    <main className="welcome-screen">
      <div className="welcome-brand">
        <BrandLogo />
      </div>

      <div className="welcome-actions">
        <ThemeToggle />
      </div>

      <span className="eyebrow">
        PERSONALIZED AI LEARNING
      </span>

      <h1>
        StackSyllab <span>AI</span>
      </h1>

      <h2>Learn. Practice. Progress.</h2>

      <p>
        Personalized learning for future developers.
      </p>

      <p role="status">{backendStatus}</p>
    </main>
  );
}

export default App;