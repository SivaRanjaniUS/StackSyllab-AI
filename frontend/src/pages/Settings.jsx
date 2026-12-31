import { useState } from 'react';

import {
  UserRound,
  GraduationCap,
  Palette,
} from 'lucide-react';

import AccountSettings from '../components/settings/AccountSettings';
import LearningPreferences from '../components/settings/LearningPreferences';
import AppearanceSettings from '../components/settings/AppearanceSettings';

import './Settings.css';


const SETTINGS_TABS = [
  {
    id: 'account',
    label: 'Account',
    icon: UserRound,
  },
  {
    id: 'learning',
    label: 'Learning preferences',
    icon: GraduationCap,
  },
  {
    id: 'appearance',
    label: 'Appearance',
    icon: Palette,
  },
];


function Settings() {
  const [activeTab, setActiveTab] = useState('account');

  return (
    <section className="settings-page">

      {/* Page introduction */}

      <header className="settings-page-header">

        <span className="eyebrow">
          MAKE STACKSYLLAB YOURS
        </span>

        <h1>Settings</h1>

        <p>
          Manage your account and personalize
          your learning experience.
        </p>

      </header>


      {/* Settings navigation */}

      <nav
        className="settings-tabs"
        aria-label="Settings sections"
      >

        {SETTINGS_TABS.map(tab => {
          const Icon = tab.icon;

          const selected = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={selected}
              aria-controls="settings-content"
              className={`settings-tab ${
                selected
                  ? 'settings-tab--active'
                  : ''
              }`}
              onClick={() => setActiveTab(tab.id)}
            >

              <Icon
                size={19}
                aria-hidden="true"
              />

              <span>{tab.label}</span>

            </button>
          );
        })}

      </nav>


      {/* Selected settings section */}

      <div
        id="settings-content"
        className="settings-content"
        aria-label={
          SETTINGS_TABS.find(
            tab => tab.id === activeTab
          )?.label
        }
      >

        {activeTab === 'account' && (
          <AccountSettings />
        )}

        {activeTab === 'learning' && (
          <LearningPreferences />
        )}

        {activeTab === 'appearance' && (
          <AppearanceSettings />
        )}

      </div>

    </section>
  );
}

export default Settings;