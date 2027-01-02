
import { useTheme } from '../../context/useTheme';
import './ThemeToggle.css';

function ThemeToggle({ compact = false }) {
  const { theme, toggleTheme } = useTheme();

  const label = theme === 'dark'
    ? 'Switch to light theme'
    : 'Switch to dark theme';

  return (
    <button
      type="button"
      className={`theme-toggle${compact ? ' theme-toggle--compact' : ''}`}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      <span
        className="theme-toggle-icon"
        aria-hidden="true"
      >
        {theme === 'dark' ? '☀' : '☾'}
      </span>

      <span className="theme-toggle-label">
        {theme === 'dark' ? 'Light mode' : 'Dark mode'}
      </span>
    </button>
  );
}

export default ThemeToggle;
