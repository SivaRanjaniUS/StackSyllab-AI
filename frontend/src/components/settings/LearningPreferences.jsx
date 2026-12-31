import { useEffect, useState } from 'react';

import {
  GraduationCap,
  Sparkles,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

import Card from '../ui/Card';
import Button from '../ui/Button';
import OptionGroup from '../ui/OptionGroup';
import AILoader from '../common/AILoader';

import { useAuth } from '../../context/useAuth';
import { useToast } from '../../context/useToast';

import {
  getProfile,
  saveProfile,
} from '../../services/profileService';

import {
  SKILL_LEVELS,
  TEACHING_PREFERENCES,
  CONTENT_DEPTHS,
  LEARNING_GOALS,
  SESSION_DURATIONS,
} from '../../constants/learningOptions';


function normalizeProfile(data) {
  return {
    skill_level: data.skill_level,
    teaching_preferences: [
      ...data.teaching_preferences,
    ],
    content_depth: data.content_depth,
    learning_goal: data.learning_goal,
    session_duration: data.session_duration,
    personalization_enabled:
      data.personalization_enabled,
  };
}


function LearningPreferences() {
  const { token, logout } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);

  const [savedProfile, setSavedProfile] =
    useState(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  const [retryCount, setRetryCount] = useState(0);


  useEffect(() => {
    let active = true;

    getProfile(token)
      .then(data => {
        if (!active) return;

        if (!data) {
          throw new Error(
            'Your learning profile could not be found.'
          );
        }

        const normalized = normalizeProfile(data);

        setProfile(normalized);
        setSavedProfile(normalized);
        setError('');
      })
      .catch(error => {
        if (!active) return;

        if (
          error.status === 401 ||
          error.status === 403
        ) {
          logout();
          return;
        }

        setError(
          error.message ||
          'Unable to load your learning preferences.'
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };

  }, [token, logout, retryCount]);


  const hasChanges =
    JSON.stringify(profile) !==
    JSON.stringify(savedProfile);


  function updateField(field, value) {
    if (saving) return;

    setProfile(previous => ({
      ...previous,
      [field]: value,
    }));
  }


  function handleRetry() {
    setLoading(true);
    setError('');

    setRetryCount(previous => previous + 1);
  }


  function handleCancel() {
    setProfile(savedProfile);
  }


  async function handleSubmit(event) {
    event.preventDefault();

    if (saving || !hasChanges || !profile) {
      return;
    }

    if (profile.teaching_preferences.length === 0) {
      showToast(
        'Select at least one teaching preference.',
        'warning'
      );

      return;
    }

    setSaving(true);

    try {
      const data = await saveProfile(
        profile,
        token
      );

      const normalized = normalizeProfile(data);

      setProfile(normalized);
      setSavedProfile(normalized);

      showToast(
        'Your learning preferences have been updated.',
        'success'
      );

    } catch (error) {
      if (
        error.status === 401 ||
        error.status === 403
      ) {
        logout();

        showToast(
          'Please sign in again.',
          'warning'
        );

        return;
      }

      showToast(
        error.message ||
        'Unable to save your learning preferences.',
        'error'
      );

    } finally {
      setSaving(false);
    }
  }


  if (loading) {
    return (
      <AILoader
        title="Loading your preferences"
        message="Retrieving your saved learning profile."
      />
    );
  }


  if (error || !profile) {
    return (
      <Card>

        <div
          className="settings-error-state"
          role="alert"
        >

          <AlertCircle
            size={30}
            aria-hidden="true"
          />

          <h2>Unable to load preferences</h2>

          <p>
            {error ||
              'Your learning profile is unavailable.'}
          </p>

          <Button
            variant="secondary"
            onClick={handleRetry}
          >
            <RefreshCw
              size={17}
              aria-hidden="true"
            />
            Try again
          </Button>

        </div>

      </Card>
    );
  }


  return (
    <form
      className="settings-section-stack"
      onSubmit={handleSubmit}
    >

      {/* Learning profile */}

      <Card>

        <div className="settings-card-heading">

          <div className="settings-card-icon">
            <GraduationCap
              size={22}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>Learning profile</h2>

            <p>
              Tell StackSyllab how you learn best.
              Your saved preferences help shape your
              personalized learning experience.
            </p>
          </div>

        </div>

        <fieldset
          className="settings-preferences-fields"
          disabled={saving}
        >

          <OptionGroup
            label="Your current skill level"
            options={SKILL_LEVELS}
            value={profile.skill_level}
            onChange={value =>
              updateField('skill_level', value)
            }
          />

          <OptionGroup
            label="How do you learn best?"
            description="Select one or more teaching preferences."
            options={TEACHING_PREFERENCES}
            value={profile.teaching_preferences}
            multiple
            onChange={value =>
              updateField(
                'teaching_preferences',
                value
              )
            }
          />

          <OptionGroup
            label="Preferred explanation depth"
            options={CONTENT_DEPTHS}
            value={profile.content_depth}
            onChange={value =>
              updateField('content_depth', value)
            }
          />

          <OptionGroup
            label="Your learning goal"
            options={LEARNING_GOALS}
            value={profile.learning_goal}
            onChange={value =>
              updateField('learning_goal', value)
            }
          />

          <OptionGroup
            label="Preferred session duration"
            options={SESSION_DURATIONS}
            value={profile.session_duration}
            onChange={value =>
              updateField('session_duration', value)
            }
          />

        </fieldset>

      </Card>


      {/* Global AI personalization */}

      <Card>

        <div className="settings-card-heading">

          <div className="settings-card-icon">
            <Sparkles
              size={22}
              aria-hidden="true"
            />
          </div>

          <div>
            <h2>AI personalization</h2>

            <p>
              Control how StackSyllab adapts to
              your learning needs.
            </p>
          </div>

        </div>

        <div className="settings-toggle-row">

          <div className="settings-toggle-content">

            <h3 id="personalization-label">
              Enable personalized learning
            </h3>

            <p id="personalization-description">
              Use your learning preferences and
              quiz performance to tailor lessons,
              recommend topics and adapt quiz
              difficulty.
            </p>

          </div>

          <button
            type="button"
            role="switch"
            aria-checked={
              profile.personalization_enabled
            }
            aria-labelledby="personalization-label"
            aria-describedby="personalization-description"
            className={`settings-switch ${
              profile.personalization_enabled
                ? 'settings-switch--active'
                : ''
            }`}
            disabled={saving}
            onClick={() =>
              updateField(
                'personalization_enabled',
                !profile.personalization_enabled
              )
            }
          >
            <span
              className="settings-switch-thumb"
              aria-hidden="true"
            />
          </button>

        </div>

        <div
          className="settings-information"
          aria-live="polite"
        >

          <Sparkles
            size={18}
            aria-hidden="true"
          />

          {profile.personalization_enabled ? (
            <p>
              Personalized learning is enabled in
              your current preferences. StackSyllab
              can use your profile and learning
              performance to adapt future content
              after you save.
            </p>
          ) : (
            <p>
              When you save with personalization
              disabled, StackSyllab will use standard
              learning defaults instead of adapting
              content to your profile and performance.
              You can still customize individual
              lessons and quizzes.
            </p>
          )}

        </div>

        <p className="settings-field-note">
          Turning off personalization does not delete
          your saved lessons, quizzes, preferences
          or learning progress.
        </p>

      </Card>


      {/* Save and cancel actions */}

      <div className="settings-save-bar">

        <p
          className="settings-save-status"
          aria-live="polite"
        >
          {hasChanges
            ? 'You have unsaved changes.'
            : 'Your preferences are up to date.'}
        </p>

        <div className="settings-form-actions">

          <Button
            variant="secondary"
            disabled={saving || !hasChanges}
            onClick={handleCancel}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            loading={saving}
            disabled={saving || !hasChanges}
          >
            Save preferences
          </Button>

        </div>

      </div>

    </form>
  );
}

export default LearningPreferences;