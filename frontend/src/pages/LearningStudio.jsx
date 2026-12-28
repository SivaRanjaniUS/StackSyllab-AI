import { useEffect, useRef, useState } from 'react';

import {
  Sparkles,
  SlidersHorizontal,
  ChevronDown,
  CheckCircle2,
  BookOpen,
  Clock,
  AlertCircle,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

import Button from '../components/ui/Button';
import AILoader from '../components/common/AILoader';

import {
  getLearningCatalog,
  generateLesson,
} from '../services/learningService';

import { getProfile } from '../services/profileService';

import {
  CONTENT_TYPE_UI,
  DEFAULT_LEARNING_REQUEST,
} from '../constants/learningStudioOptions';

import './LearningStudio.css';


function LearningStudio() {

  const { token, logout } = useAuth();
  const { showToast } = useToast();

  const [catalog, setCatalog] = useState(null);
  const [profile, setProfile] = useState(null);

  const [form, setForm] = useState({
    ...DEFAULT_LEARNING_REQUEST,
  });

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [customizeOpen, setCustomizeOpen] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [lesson, setLesson] = useState(null);

  const requestInProgress = useRef(false);
  const resultRef = useRef(null);


  // Load catalogue and learner profile

  useEffect(() => {

    let active = true;

    async function loadStudio() {

      setInitialLoading(true);
      setInitialError('');

      try {

        const [catalogData, profileData] =
          await Promise.all([
            getLearningCatalog(token),
            getProfile(token),
          ]);

        if (!active) return;

        setCatalog(catalogData);
        setProfile(profileData);

      } catch (error) {

        if (!active) return;

        if (error.status === 401 || error.status === 403) {
          logout();
          return;
        }

        setInitialError(error.message);

      } finally {

        if (active) {
          setInitialLoading(false);
        }

      }

    }

    loadStudio();

    return () => {
      active = false;
    };

  }, [token, logout, retryCount]);


  // Update individual form fields

  function updateField(field, value) {

    setForm(previous => ({
      ...previous,
      [field]: value,
    }));

    setGenerationError('');

  }


  // Determine effective personalization

  const personalized = Boolean(
    form.personalize &&
    profile?.personalization_enabled
  );

  const effectiveSkillLevel =
    form.skill_level ||
    (personalized
      ? profile?.skill_level
      : 'beginner') ||
    'beginner';

  const effectiveDuration =
    personalized
      ? profile?.session_duration || 30
      : 30;


  // Generate personalized learning content

  async function handleGenerate(event) {

    event.preventDefault();

    if (requestInProgress.current) return;

    if (!form.subject) {
      setGenerationError('Please select a subject.');
      return;
    }

    if (form.topic.trim().length < 2) {
      setGenerationError(
        'Please enter a topic with at least two characters.'
      );
      return;
    }

    requestInProgress.current = true;

    setGenerating(true);
    setGenerationError('');
    setLesson(null);

    try {

      const data = await generateLesson(
        {
          ...form,
          topic: form.topic.trim(),
          custom_instructions:
            form.custom_instructions.trim(),
        },
        token
      );

      setLesson(data);

      showToast(
        'Your personalized learning content is ready!',
        'success'
      );

    } catch (error) {

      if (error.status === 401 || error.status === 403) {
        logout();
        return;
      }

      const message =
        error.message ||
        'Unable to generate your lesson. Please try again.';

      setGenerationError(message);

      showToast(message, 'error');

    } finally {

      requestInProgress.current = false;
      setGenerating(false);

    }

  }


  // Bring the generated lesson into view

  useEffect(() => {

    if (lesson) {
      resultRef.current?.focus();
      resultRef.current?.scrollIntoView({
        block: 'start',
      });
    }

  }, [lesson]);


  // Initial loading state

  if (initialLoading) {

    return (
      <div className="studio-loading">
        <AILoader
          title="Preparing your Learning Studio"
          message="Loading your subjects and learning preferences."
        />
      </div>
    );

  }


  // Initial error state

  if (initialError) {

    return (
      <div className="studio-error-state">

        <AlertCircle size={36} />

        <h2>Unable to load Learning Studio</h2>

        <p>{initialError}</p>

        <Button
          onClick={() =>
            setRetryCount(previous => previous + 1)
          }
        >
          Try again
        </Button>

      </div>
    );

  }


  return (

    <div className="learning-studio">

      {/* Hero banner */}

      <section className="studio-hero">

        <div className="studio-hero-content">

          <span className="studio-eyebrow">
            YOUR PERSONAL AI INSTRUCTOR
          </span>

          <h1>Learn anything. Your way.</h1>

<p>
  Personalized learning, built around you.
</p>

        </div>

        <div
          className="studio-hero-art"
          aria-hidden="true"
        >
          <BookOpen size={76} strokeWidth={1.2} />
          <Sparkles
            size={30}
            className="studio-hero-sparkle"
          />
        </div>

      </section>


      {/* Learning generation form */}

      <form
        className="studio-form"
        onSubmit={handleGenerate}
      >

        <div className="studio-form-heading">
  <h2>Create your lesson</h2>
</div>


        <fieldset
          className="studio-fields"
          disabled={generating}
        >

          {/* Subject and topic */}

          <div className="studio-input-grid">

            <div className="studio-field">

              <label htmlFor="learning-subject">
                <span>01</span> Choose your subject
              </label>

              <select
                id="learning-subject"
                value={form.subject}
                onChange={event =>
                  updateField(
                    'subject',
                    event.target.value
                  )
                }
                required
              >

                <option value="">
                  Select a subject
                </option>

                {Object.entries(
                  catalog?.subject_categories || {}
                ).map(([category, subjects]) => (

                  <optgroup
                    key={category}
                    label={category}
                  >

                    {subjects.map(subject => (

                      <option
                        key={subject}
                        value={subject}
                      >
                        {subject}
                      </option>

                    ))}

                  </optgroup>

                ))}

              </select>

            </div>


            <div className="studio-field">

              <label htmlFor="learning-topic">
                <span>02</span> Enter your topic
              </label>

              <input
                id="learning-topic"
                type="text"
                placeholder="e.g. Decorators, recursion"
                value={form.topic}
                maxLength={200}
                minLength={2}
                required
                onChange={event =>
                  updateField(
                    'topic',
                    event.target.value
                  )
                }
              />

            </div>

          </div>


          {/* Content type cards */}

          <fieldset className="studio-content-fieldset">

            <legend>
              <span>03</span> How would you like to learn?
            </legend>

            <div className="studio-content-grid">

              {Object.entries(
                catalog?.content_types || {}
              ).map(([value, label]) => {

                const option = CONTENT_TYPE_UI[value];

                const Icon = option?.icon || BookOpen;

                const selected =
                  form.content_type === value;

                return (

                  <button
                    key={value}
                    type="button"
                    aria-pressed={selected}
                    className={
                      `studio-content-option ${
                        selected ? 'selected' : ''
                      }`
                    }
                    onClick={() =>
                      updateField('content_type', value)
                    }
                  >

                    <div className="studio-option-top">

                      <Icon size={23} />

                      {selected && (
                        <CheckCircle2
                          size={17}
                          className="studio-selected-icon"
                        />
                      )}

                    </div>

                    <strong>{label}</strong>

                    <span>
                      {option?.description ||
                        'Explore this learning format'}
                    </span>

                  </button>

                );

              })}

            </div>

          </fieldset>


          {/* Personalization summary */}

          <div className="studio-personalization">

            <div className="studio-personalization-title">

              {personalized
                ? <CheckCircle2 size={21} />
                : <GraduationCap size={21} />
              }

              <strong>
                {personalized
                  ? 'Personalized for you'
                  : 'Standard learning experience'}
              </strong>

            </div>

            <p>
              {personalized
                ? 'Your saved learning preferences will be applied automatically.'
                : 'Standard preferences will be used for this lesson.'}
            </p>

            <div className="studio-profile-tags">

              <span>
                <GraduationCap size={15} />
                {effectiveSkillLevel}
              </span>

              <span>
                <Clock size={15} />
                {effectiveDuration} minutes
              </span>

            </div>

          </div>


          {/* Optional customization */}

          <div className="studio-customization">

            <button
              type="button"
              className="studio-customize-trigger"
              aria-expanded={customizeOpen}
              aria-controls="studio-custom-options"
              onClick={() =>
                setCustomizeOpen(previous => !previous)
              }
            >

              <SlidersHorizontal size={19} />

              <span>Customize your lesson</span>

              <span className="studio-optional">
                Optional
              </span>

              <ChevronDown
                size={19}
                className={
                  customizeOpen ? 'chevron-open' : ''
                }
              />

            </button>


            {customizeOpen && (

              <div
                id="studio-custom-options"
                className="studio-custom-options"
              >

                <div className="studio-field">

                  <label htmlFor="lesson-skill-level">
                    Difficulty level
                  </label>

                  <select
                    id="lesson-skill-level"
                    value={form.skill_level || ''}
                    onChange={event =>
                      updateField(
                        'skill_level',
                        event.target.value || null
                      )
                    }
                  >

                    <option value="">
                      Automatic ({personalized
                        ? 'saved profile'
                        : 'standard default'})
                    </option>

                    {(catalog?.skill_levels || [])
                      .map(level => (

                        <option
                          key={level}
                          value={level}
                        >
                          {level.charAt(0).toUpperCase()
                            + level.slice(1)}
                        </option>

                      ))
                    }

                  </select>

                </div>


                <label className="studio-checkbox">

                  <input
                    type="checkbox"
                    checked={personalized}
                    disabled={
                      !profile?.personalization_enabled
                    }
                    onChange={event =>
                      updateField(
                        'personalize',
                        event.target.checked
                      )
                    }
                  />

                  <span>
                    <strong>
                      Use my learning preferences
                    </strong>

                    <small>
                      {!profile?.personalization_enabled
                        ? 'Personalization is disabled in your learning profile.'
                        : 'Tailor this lesson to your saved learning profile.'}
                    </small>

                  </span>

                </label>


                <div className="studio-field">

                  <label htmlFor="custom-instructions">
                    Additional instructions
                  </label>

                  <textarea
                    id="custom-instructions"
                    rows={3}
                    maxLength={500}
                    value={form.custom_instructions}
                    placeholder="e.g. Explain using a real-world example..."
                    onChange={event =>
                      updateField(
                        'custom_instructions',
                        event.target.value
                      )
                    }
                  />

                  <small className="studio-character-count">
                    {form.custom_instructions.length}/500
                  </small>

                </div>

              </div>

            )}

          </div>

        </fieldset>


        {/* Error message */}

        {generationError && (

          <div
            className="studio-inline-error"
            role="alert"
          >
            <AlertCircle size={19} />
            <span>{generationError}</span>
          </div>

        )}


        {/* Generate button */}

        <Button
          type="submit"
          className="studio-generate-button"
          loading={generating}
        >

          <Sparkles size={20} />

          Generate my lesson

          <ArrowRight size={18} />

        </Button>

      </form>


      {/* Customized AI loading animation */}

      {generating && (

        <section className="studio-generation-state">

          <AILoader
            title="Creating your learning experience"
            message={
              personalized
                ? 'Our AI is preparing content using your topic and learning preferences. This may take a moment.'
                : 'Our AI is preparing content based on your selected topic and learning format.'
            }
          />

          <p className="studio-wait-note">
            Please keep this page open while
            your lesson is being generated.
          </p>

        </section>

      )}


      {/* Temporary lesson preview */}

      {lesson && (

        <section
          className="studio-result-preview"
          ref={resultRef}
          tabIndex={-1}
          aria-label="Generated lesson"
        >

          <div className="studio-result-status">
            <CheckCircle2 size={21} />
            Your lesson is ready
          </div>

          <h2>{lesson.lesson.title}</h2>

          <p>{lesson.lesson.introduction}</p>

          <div className="studio-result-meta">

            <span>{lesson.subject}</span>

            <span>{lesson.skill_level}</span>

            <span>
              {lesson.personalized
                ? 'Personalized'
                : 'Standard'}
            </span>

          </div>

          <h3>Learning objectives</h3>

          <ul>

            {lesson.lesson.learning_objectives
              .map((objective, index) => (

                <li key={index}>
                  {objective}
                </li>

              ))
            }

          </ul>

        </section>

      )}

    </div>

  );

}

export default LearningStudio;