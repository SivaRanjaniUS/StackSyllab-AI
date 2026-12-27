import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';

import { useAuth } from '../../context/useAuth';
import { getProfile } from '../../services/profileService';

import AILoader from './AILoader';
import Button from '../ui/Button';

function ProfileGuard({
  children,
  onboardingOnly = false,
}) {
  const { token, logout } = useAuth();

  const [result, setResult] = useState({
    status: 'loading',
    profile: null,
  });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getProfile(token)
      .then(profile => {
        if (active) {
          setResult({
            status: 'success',
            profile,
          });
        }
      })
      .catch(error => {
        if (!active) return;

        setResult({
          status:
            error.status === 401 || error.status === 403
              ? 'unauthorized'
              : 'error',
          profile: null,
        });
      });

    return () => {
      active = false;
    };
  }, [token, attempt]);

  function retry() {
    setResult({
      status: 'loading',
      profile: null,
    });

    setAttempt(previous => previous + 1);
  }

  if (result.status === 'loading') {
    return (
      <AILoader
        title="Preparing your learning space"
        message="Checking your learning preferences."
      />
    );
  }

  if (result.status === 'unauthorized') {
    return (
      <main className="welcome-screen">
        <h2>Please sign in again</h2>
        <p>Your session is no longer valid.</p>
        <Button onClick={logout}>
          Return to login
        </Button>
      </main>
    );
  }

  if (result.status === 'error') {
    return (
      <main className="welcome-screen">
        <h2>Unable to load your profile</h2>
        <p>Please check your connection and try again.</p>

        <Button onClick={retry}>
          Try again
        </Button>

        <Button variant="ghost" onClick={logout}>
          Sign out
        </Button>
      </main>
    );
  }

  if (onboardingOnly && result.profile) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!onboardingOnly && !result.profile) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}

export default ProfileGuard;