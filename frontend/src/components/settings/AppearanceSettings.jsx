import {
  Palette,
  Sun,
  Moon,
  CheckCircle2,
  Circle,
  Monitor,
} from 'lucide-react';

import Card from '../ui/Card';

import { useTheme } from '../../context/useTheme';


const THEME_OPTIONS = [
  {
    value: 'dark',
    label: 'Dark mode',
    description: 'Our signature dark appearance.',
    icon: Moon,
  },
  {
    value: 'light',
    label: 'Light mode',
    description: 'A clean and brighter appearance.',
    icon: Sun,
  },
];


function ThemePreview({ mode }) {
  return (
    <div
      className={`settings-theme-preview settings-theme-preview--${mode}`}
      aria-hidden="true"
    >

      <div className="settings-preview-header">
        <span className="settings-preview-brand" />
        <span className="settings-preview-header-line" />
        <span className="settings-preview-avatar" />
      </div>

      <div className="settings-preview-body">

        <div className="settings-preview-sidebar">
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="settings-preview-content">

          <div className="settings-preview-hero">
            <span />
            <span />
          </div>

          <div className="settings-preview-grid">
            <div />
            <div />
            <div />
          </div>

          <div className="settings-preview-panel">
            <span />
            <span />
          </div>

        </div>

      </div>

    </div>
  );
}


function AppearanceSettings() {
  const { theme, changeTheme } = useTheme();

  return (
    <div className="settings-section-stack">

      <Card>

        <div className="settings-card-heading">

          <div className="settings-card-icon">
            <Palette size={22} aria-hidden="true" />
          </div>

          <div>
            <h2>Theme preference</h2>

            <p>
              Choose the appearance that feels
              comfortable for you.
            </p>
          </div>

        </div>

        <fieldset className="settings-theme-fieldset">

          <legend>Choose your theme</legend>

          <div className="settings-theme-grid">

            {THEME_OPTIONS.map(option => {
              const Icon = option.icon;

              const selected =
                theme === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={selected}
                  className={`settings-theme-option ${
                    selected
                      ? 'settings-theme-option--selected'
                      : ''
                  }`}
                  onClick={() =>
                    changeTheme(option.value)
                  }
                >

                  <ThemePreview
                    mode={option.value}
                  />

                  <div className="settings-theme-details">

                    <div className="settings-theme-label">

                      <Icon
                        size={19}
                        aria-hidden="true"
                      />

                      <span>{option.label}</span>

                      {selected ? (
                        <CheckCircle2
                          size={20}
                          className="settings-theme-indicator"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          size={20}
                          className="settings-theme-indicator"
                          aria-hidden="true"
                        />
                      )}

                    </div>

                    <p>{option.description}</p>

                  </div>

                </button>
              );
            })}

          </div>

        </fieldset>

        <div
          className="settings-information"
          aria-live="polite"
        >

          <Monitor size={18} aria-hidden="true" />

          <p>
            {theme === 'dark'
              ? 'Dark mode'
              : 'Light mode'} is currently active.
            Your theme preference is applied
            immediately and remembered in this browser.
          </p>

        </div>

      </Card>

    </div>
  );
}

export default AppearanceSettings;