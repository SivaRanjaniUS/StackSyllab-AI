import { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';

import Sidebar from './Sidebar';
import Topbar from './Topbar';
import ConfirmModal from '../ui/ConfirmModal';

import { useAuth } from '../../context/useAuth';
import { useToast } from '../../context/useToast';

import './AppLayout.css';

function AppLayout() {
  const { logout } = useAuth();
  const { showToast } = useToast();

  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarOpen]);

  function handleLogout() {
    setConfirmLogout(false);
    setSidebarOpen(false);

    logout();

    showToast('Signed out successfully', 'success');

    navigate('/login', { replace: true });
  }

  return (
    <div className="app-layout">

      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => {
          setSidebarOpen(false);
          setConfirmLogout(true);
        }}
      />

      <div className="app-main">

        <Topbar
          menuOpen={sidebarOpen}
          onMenuClick={() =>
            setSidebarOpen(previous => !previous)
          }
        />

        <main className="app-content">
          <Outlet />
        </main>

      </div>

      <ConfirmModal
        open={confirmLogout}
        title="Sign out?"
        message="You can sign in again to continue learning."
        confirmText="Sign out"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={handleLogout}
      />

    </div>
  );
}

export default AppLayout;