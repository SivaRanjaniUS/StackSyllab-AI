import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import BrandLogo from '../components/common/BrandLogo';
import ThemeToggle from '../components/common/ThemeToggle';

import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import OptionGroup from '../components/ui/OptionGroup';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

import { saveProfile } from '../services/profileService';

import {
  SKILL_LEVELS,
  TEACHING_PREFERENCES,
  CONTENT_DEPTHS,
  LEARNING_GOALS,
  SESSION_DURATIONS,
  DEFAULT_PROFILE,
} from '../constants/learningOptions';

import './Onboarding.css';

function Onboarding() {
  const { user, token, logout } = useAuth();
  const { showToast } = useToast();

  const navigate = useNavigate();

  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setProfile(previous => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    if (profile.teaching_preferences.length === 0) {
      showToast(
        'Select at least one teaching preference.',
        'warning'
      );
      return;
    }

    setSubmitting(true);

    try {
      await saveProfile(profile, token);

      showToast(
        'Your learning profile is ready!',
        'success'
      );

      navigate('/dashboard', { replace: true });

    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        logout();
        showToast('Please sign in again.', 'warning');
        return;
      }

      showToast(
        error.message || 'Unable to save preferences.',
        'error'
      );

    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="onboarding-page">

      <header className="onboarding-header">
        <BrandLogo />

        <div className="onboarding-header-actions">
          <ThemeToggle />

          <Button
            variant="ghost"
            onClick={logout}
            disabled={submitting}
          >
            Sign out
          </Button>
        </div>
      </header>

      <section className="onboarding-content">

        <div className="onboarding-intro">

          <span className="eyebrow">
            MAKE LEARNING YOURS
          </span>

          <h1>Your journey starts here.</h1>

          <p>
            Welcome, {user.name.split(' ')[0]}!
            Tell us how you learn best.
            We'll personalize your learning experience.
          </p>

        </div>

        <Card>

          <form
            className="onboarding-form"
            onSubmit={handleSubmit}
          >

            <OptionGroup
              label="01. Your current skill level"
              options={SKILL_LEVELS}
              value={profile.skill_level}
              onChange={value =>
                updateField('skill_level', value)
              }
            />

            <OptionGroup
              label="02. How do you learn best?"
              description="Select one or more teaching preferences."
              options={TEACHING_PREFERENCES}
              value={profile.teaching_preferences}
              multiple
              onChange={value =>
                updateField('teaching_preferences', value)
              }
            />

            <OptionGroup
              label="03. Preferred explanation depth"
              options={CONTENT_DEPTHS}
              value={profile.content_depth}
              onChange={value =>
                updateField('content_depth', value)
              }
            />

            <OptionGroup
              label="04. Your learning goal"
              options={LEARNING_GOALS}
              value={profile.learning_goal}
              onChange={value =>
                updateField('learning_goal', value)
              }
            />

            <OptionGroup
              label="05. Preferred session duration"
              options={SESSION_DURATIONS}
              value={profile.session_duration}
              onChange={value =>
                updateField('session_duration', value)
              }
            />

            <Button
              type="submit"
              loading={submitting}
              className="onboarding-submit"
            >
              Start my learning journey
            </Button>

            <p className="onboarding-note">
              You can change your preferences anytime.
            </p>

          </form>

        </Card>

      </section>

    </main>
  );
}

export default Onboarding;