import { Link, NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';

import BrandLogo from '../common/BrandLogo';

import {
  NAV_ITEMS,
  SETTINGS_ITEM,
} from '../../constants/navigation';

import './Sidebar.css';

function Sidebar({ open, onClose, onLogout }) {
  function renderLink(item) {
    const Icon = item.icon;

    return (
      <NavLink
        key={item.path}
        to={item.path}
        onClick={onClose}
        className={({ isActive }) =>
          `sidebar-link ${isActive ? 'sidebar-link--active' : ''}`
        }
      >
        <Icon size={20} aria-hidden="true" />
        <span>{item.label}</span>
      </NavLink>
    );
  }

  return (
    <>
      {open && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={onClose}
        />
      )}

      <aside
        id="app-sidebar"
        className={`sidebar ${open ? 'sidebar--open' : ''}`}
      >
        <div className="sidebar-brand">
          <Link
  to="/dashboard"
  className="sidebar-brand-link"
  aria-label="StackSyllab AI — Go to dashboard"
  onClick={onClose}
>
  <BrandLogo />
</Link>

          <button
            type="button"
            className="sidebar-close"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X size={22} />
          </button>
        </div>

        <nav
          className="sidebar-navigation"
          aria-label="Main navigation"
        >
          <span className="sidebar-section-label">
            WORKSPACE
          </span>

          {NAV_ITEMS.map(renderLink)}
        </nav>

        <div className="sidebar-bottom">
          <span className="sidebar-section-label">
            ACCOUNT
          </span>

          {renderLink(SETTINGS_ITEM)}

          <button
            type="button"
            className="sidebar-link sidebar-logout"
            onClick={onLogout}
          >
            <LogOut size={20} aria-hidden="true" />
            <span>Sign out</span>
          </button>

          <div className="sidebar-footer">
            Learn. Practice. Progress.
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;