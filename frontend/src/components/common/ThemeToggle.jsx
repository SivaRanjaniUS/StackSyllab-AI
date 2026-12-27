import { useTheme } from '../../context/useTheme';
import './ThemeToggle.css';

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggleTheme}
      aria-label={
        theme === 'dark'
          ? 'Switch to light theme'
          : 'Switch to dark theme'
      }
    >
      <span aria-hidden="true">
        {theme === 'dark' ? '☀' : '☾'}
      </span>

      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
    </button>
  );
}

export default ThemeToggle;