import { Link, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';

import ThemeToggle from '../common/ThemeToggle';

import { useAuth } from '../../context/useAuth';

import {
  NAV_ITEMS,
  SETTINGS_ITEM,
} from '../../constants/navigation';

import './Topbar.css';

function Topbar({ onMenuClick, menuOpen }) {
  const { user } = useAuth();
  const location = useLocation();

  const currentPage = [
    ...NAV_ITEMS,
    SETTINGS_ITEM,
  ].find(item => item.path === location.pathname);

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0])
    .join('')
    .toUpperCase();

  return (
    <header className="app-topbar">

      <div className="topbar-left">
        <button
          type="button"
          className="topbar-menu"
          aria-label="Open navigation"
          aria-expanded={menuOpen}
          aria-controls="app-sidebar"
          onClick={onMenuClick}
        >
          <Menu size={24} />
        </button>

        <span className="topbar-page-title">
          {currentPage?.label || 'Workspace'}
        </span>
      </div>

      <div className="topbar-actions">

        <ThemeToggle />

        <Link
          to="/settings"
          className="topbar-profile"
          aria-label="Open profile settings"
        >
          <span className="profile-avatar">
            {initials}
          </span>

          <span className="topbar-user-name">
            {user.name}
          </span>
        </Link>

      </div>

    </header>
  );
}

export default Topbar;