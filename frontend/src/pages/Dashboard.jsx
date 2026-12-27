import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import BrandLogo from '../components/common/BrandLogo';
import ThemeToggle from '../components/common/ThemeToggle';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmModal from '../components/ui/ConfirmModal';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

function Dashboard() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();

  const navigate = useNavigate();

  const [confirmLogout, setConfirmLogout] =
    useState(false);

  function handleLogout() {
    setConfirmLogout(false);

    logout();

    showToast('Signed out successfully', 'success');

    navigate('/login', { replace: true });
  }

  return (
    <main className="welcome-screen">

      <div className="welcome-brand">
        <BrandLogo />
      </div>

      <div className="welcome-actions">
        <ThemeToggle />
      </div>

      <Card>

        <span className="eyebrow">
          YOUR LEARNING JOURNEY
        </span>

        <h1>Welcome, {user.name}!</h1>

        <p>{user.email}</p>

        <p>
          Your personalized learning space is
          taking shape.
        </p>

        <Button
          variant="secondary"
          onClick={() => setConfirmLogout(true)}
        >
          Sign out
        </Button>

      </Card>

      <ConfirmModal
        open={confirmLogout}
        title="Sign out?"
        message="You can sign in again to continue learning."
        confirmText="Sign out"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
      />

    </main>
  );
}

export default Dashboard;