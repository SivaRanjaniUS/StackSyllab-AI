
import { useEffect, useRef, useState } from 'react';

import { useLocation } from 'react-router-dom';

import {
  readLearningNavigation,
  getRecommendedLevel,
} from '../utils/learningNavigation';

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
  Pencil,
  RefreshCw,
  Plus,
} from 'lucide-react';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

import Button from '../components/ui/Button';
import AILoader from '../components/common/AILoader';
import LessonReader from '../components/learning/LessonReader';

import {
  getLearningCatalog,
  generateLesson,
  getSavedLesson,
} from '../services/learningService';

import { getProfile } from '../services/profileService';

import {
  CONTENT_TYPE_UI,
  DEFAULT_LEARNING_REQUEST,
  KNOWLEDGE_SOURCE_OPTIONS,
} from '../constants/learningStudioOptions';

import './LearningStudio.css';


function LearningStudio() {

  const location = useLocation();

  const navigation = readLearningNavigation(
    location.search
  );

  return (
    <LearningStudioContent
      key={location.key}
      incomingLessonId={navigation.lessonId}
      incomingSubject={navigation.subject}
      incomingTopic={navigation.topic}
      incomingRecommendation={navigation.recommendation}
    />
  );

}


function LearningStudioContent({
  incomingLessonId,
  incomingSubject,
  incomingTopic,
  incomingRecommendation,
}) {

  const { token, logout } = useAuth();
  const { showToast } = useToast();

  const [catalog, setCatalog] = useState(null);
  const [profile, setProfile] = useState(null);

  const [form, setForm] = useState(() => ({
  ...DEFAULT_LEARNING_REQUEST,
  subject: incomingSubject,
  topic: incomingTopic,
}));
  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [recommendationActive, setRecommendationActive] =
  useState(Boolean(
    incomingRecommendation && !incomingLessonId
  ));

  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [lesson, setLesson] = useState(null);

  const [editing, setEditing] = useState(false);
  const [lastRequest, setLastRequest] = useState(null);

  const requestInProgress = useRef(false);
  const resultRef = useRef(null);
  const formRef = useRef(null);
  const loaderRef = useRef(null);

  const readingMode = Boolean(lesson && !editing);

  // Load catalogue, learner profile and requested lesson.

useEffect(() => {

  let active = true;

  async function loadStudio() {

    setInitialLoading(true);
    setInitialError('');

    try {

      const [
        catalogData,
        profileData,
        savedLesson,
      ] = await Promise.all([

        getLearningCatalog(token),

        getProfile(token),

        incomingLessonId
          ? getSavedLesson(incomingLessonId, token)
          : Promise.resolve(null),

      ]);

      if (!active) return;

      setCatalog(catalogData);
      setProfile(profileData);

      if (savedLesson) {

        const restoredSettings = {

          ...DEFAULT_LEARNING_REQUEST,

          subject: savedLesson.subject,

          topic: savedLesson.topic,

          content_type: savedLesson.content_type,

          skill_level: savedLesson.skill_level,

          personalize: savedLesson.personalized,

          knowledge_source:
            savedLesson.retrieval_metadata
              ?.knowledge_source || 'ai_only',

          custom_instructions:
            savedLesson.custom_instructions || '',

        };

        setLesson(savedLesson);

        setForm(restoredSettings);

        setLastRequest(restoredSettings);

        setEditing(false);

      } else {

        const availableSubjects = Object.values(
          catalogData.subject_categories || {}
        ).flat();

        setForm(previous => ({
          ...previous,
          subject: availableSubjects.includes(
            incomingSubject
          )
            ? incomingSubject
            : '',
          topic: incomingTopic,
        }));

      }

    } catch (error) {

      if (!active) return;

      if (error.status === 401 || error.status === 403) {

        logout();
        return;

      }

      setInitialError(

        error.status === 404 && incomingLessonId

          ? 'This saved lesson is unavailable or may have been deleted.'

          : error.message ||
            'Unable to load your Learning Studio.'

      );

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

}, [
  token,
  logout,
  retryCount,
  incomingLessonId,
  incomingSubject,
  incomingTopic,
]);


  // Update individual form fields

  function updateField(field, value) {

  if (
    (field === 'subject' || field === 'topic') &&
    value !== form[field]
  ) {

    setRecommendationActive(false);

  }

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


// Determine whether the incoming recommendation applies.

const hasActiveRecommendation = Boolean(

  recommendationActive &&

  personalized &&

  form.subject &&

  form.subject === incomingSubject &&

  form.topic.trim() === incomingTopic.trim() &&

  form.topic.trim().length >= 2

);


// Calculate the recommended skill level.

const recommendedSkillLevel =
  hasActiveRecommendation
    ? getRecommendedLevel(
        profile?.skill_level,
        incomingRecommendation
      )
    : null;


// Manual difficulty takes priority.

const effectiveSkillLevel =

  form.skill_level ||

  recommendedSkillLevel ||

  (personalized
    ? profile?.skill_level
    : 'beginner') ||

  'beginner';


const effectiveDuration =
  personalized
    ? profile?.session_duration || 30
    : 30;


const recommendationApplied = Boolean(

  recommendedSkillLevel &&

  !form.skill_level

);


const recommendationMessages = {

  revisit:
    'Based on your concept practice, we suggest revisiting the fundamentals at a comfortable level.',

  reinforce:
    'Based on your concept practice, we suggest strengthening your understanding at your current level.',

  challenge:
    'Based on your concept practice, we suggest exploring this topic at a more challenging level, where possible.',

};

  // Submit the generation form

  async function handleGenerate(event) {

  event.preventDefault();

  const settings = {

    ...form,

    skill_level:
      form.skill_level ||
      recommendedSkillLevel ||
      null,

  };

  await requestLesson(settings);

}


  // Generate and automatically save a lesson

  async function requestLesson(settings) {

    if (requestInProgress.current) return;

    if (!settings.subject) {

      setGenerationError('Please select a subject.');

      return;

    }

    if (settings.topic.trim().length < 2) {

      setGenerationError(
        'Please enter a topic with at least two characters.'
      );

      return;

    }

    const requestData = {
      ...settings,
      topic: settings.topic.trim(),
      custom_instructions:
        settings.custom_instructions.trim(),
    };

    requestInProgress.current = true;

    setGenerating(true);
    setGenerationError('');

    // Retain the previous lesson until a new one succeeds.

    try {

      const data = await generateLesson(
        requestData,
        token
      );

      setLesson(data);
      setLastRequest(requestData);
      setForm(requestData);
setRecommendationActive(false);
setEditing(false);

      showToast(
        'Your lesson is ready and saved to My Learning!',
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


  // Reopen the form with previous settings

  function handleEditSettings() {

    if (generating) return;

    if (lastRequest) {
      setForm({ ...lastRequest });
    }

    setGenerationError('');
    setCustomizeOpen(true);
    setEditing(true);

  }


  // Return to the previous lesson without an AI request

  function handleCancelEdit() {

    if (generating) return;

    if (lastRequest) {
      setForm({ ...lastRequest });
    }

    setGenerationError('');
    setEditing(false);

  }


  // Start a new lesson configuration

  function handleNewLesson() {

  if (generating) return;

  setRecommendationActive(false);

  setForm({
    ...DEFAULT_LEARNING_REQUEST,
  });

  setGenerationError('');
  setCustomizeOpen(false);
  setEditing(true);

}


  // Generate another version using previous settings

  function handleRegenerate() {

    if (!lastRequest || generating) return;

    requestLesson(lastRequest);

  }


  // Bring the appropriate interface into view

  useEffect(() => {

    if (lesson && !editing) {

      resultRef.current?.focus({
        preventScroll: true,
      });

      resultRef.current?.scrollIntoView({
        block: 'start',
      });

    } else if (editing) {

      formRef.current?.scrollIntoView({
        block: 'start',
      });

      formRef.current
        ?.querySelector('#learning-topic')
        ?.focus({
          preventScroll: true,
        });

    }

  }, [lesson, editing]);


  // Bring the loading animation into view

  useEffect(() => {

    if (generating) {

      loaderRef.current?.scrollIntoView({
        block: 'center',
      });

    }

  }, [generating]);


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

      {/* Generation workspace */}

      {!readingMode && (

        <>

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
            ref={formRef}
          >

            <div className="studio-form-heading">

              <h2>
                {lesson && editing
                  ? 'Configure your next lesson'
                  : 'Create your lesson'}
              </h2>

              {lesson && editing && (

                <p>
                  Your previous lesson is safely saved.
                  Customize your next learning experience.
                </p>

              )}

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

  {recommendationApplied

    ? `${recommendationMessages[incomingRecommendation]} You can change the suggested difficulty below.`

    : personalized

      ? 'Your saved learning preferences will be applied automatically.'

      : 'Standard preferences will be used for this lesson.'}

</p>

                <div className="studio-profile-tags">

                  <span>
                    <GraduationCap size={15} />
                    {effectiveSkillLevel}

{recommendationApplied && ' · Recommended'}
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

                    {/* Difficulty level */}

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

  {hasActiveRecommendation

    ? `Automatic (recommended: ${recommendedSkillLevel})`

    : personalized

      ? 'Automatic (saved profile)'

      : 'Automatic (standard default)'}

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


                    {/* Personalization checkbox */}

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

                    {/* Knowledge source selection */}

<fieldset className="studio-knowledge-fieldset">

  <legend>Knowledge source</legend>

  <div className="studio-knowledge-options">

    {KNOWLEDGE_SOURCE_OPTIONS.map(option => {

      const Icon = option.icon;

      const selected =
        form.knowledge_source === option.value;

      return (

        <label
          key={option.value}
          className={
            `studio-knowledge-option ${
              selected ? 'selected' : ''
            }`
          }
        >

          <input
            type="radio"
            name="knowledge_source"
            value={option.value}
            checked={selected}
            onChange={event =>
              updateField(
                'knowledge_source',
                event.target.value
              )
            }
          />

          <div className="studio-knowledge-content">

            <div className="studio-knowledge-title">

              <strong>{option.label}</strong>

              {option.recommended && (

                <span className="studio-recommended-tag">
                  Recommended
                </span>

              )}

            </div>

            <small>{option.description}</small>

          </div>

          <Icon
            size={21}
            className="studio-knowledge-icon"
            aria-hidden="true"
          />

        </label>

      );

    })}

  </div>

  <p className="studio-knowledge-note">

    <AlertCircle size={16} />

    <span>
      Relevant excerpts from your uploaded materials
      may be sent to our AI providers during generation.
      AI-generated explanations may contain inaccuracies
      or information beyond your source materials.
    </span>

  </p>

</fieldset>


                    {/* Additional instructions */}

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


            {/* Generation error */}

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


            {/* Cancel editing */}

            {lesson && editing && (

              <Button
                type="button"
                variant="secondary"
                className="studio-cancel-edit"
                disabled={generating}
                onClick={handleCancelEdit}
              >

                Return to previous lesson

              </Button>

            )}

          </form>

        </>

      )}


      {/* Dedicated lesson toolbar */}

      {readingMode && (

        <section
          className="studio-reader-toolbar"
          aria-label="Lesson controls"
        >

          <div className="studio-toolbar-top">

            <div className="studio-toolbar-heading">

              <BookOpen size={21} />

              <strong>Learning workspace</strong>

            </div>


            <div className="studio-toolbar-actions">

              <Button
                variant="ghost"
                disabled={generating}
                onClick={handleEditSettings}
              >

                <Pencil size={16} />

                Edit settings

              </Button>


              <Button
                variant="secondary"
                disabled={generating}
                onClick={handleNewLesson}
              >

                <Plus size={17} />

                New lesson

              </Button>

            </div>

          </div>


          <div className="studio-toolbar-bottom">

            <div className="studio-toolbar-tags">

              <span>{lesson.subject}</span>

              <span>{lesson.topic}</span>

              <span>{lesson.skill_level}</span>

              <span>

                {catalog?.content_types?.[lesson.content_type]
                  || lesson.content_type.replaceAll('_', ' ')}

              </span>

            </div>


            <Button
              variant="ghost"
              disabled={generating}
              onClick={handleRegenerate}
            >

              <RefreshCw size={16} />

              Regenerate

            </Button>

          </div>

        </section>

      )}


      {/* Customized AI loading animation */}

      {generating && (

        <section
          className="studio-generation-state"
          ref={loaderRef}
        >

          <AILoader
  title="Creating your learning experience"
  message={
    form.knowledge_source === 'ai_only'

      ? 'Our AI is preparing your lesson using general knowledge and your selected learning settings.'

      : form.knowledge_source === 'documents_only'

        ? 'Searching your study materials and preparing a document-focused lesson.'

        : 'Searching for relevant study materials and preparing your personalized learning experience.'
  }
/>

          <p className="studio-wait-note">

            Please keep this page open while
            your lesson is being generated.

          </p>

        </section>

      )}


      {/* Dedicated lesson reading workspace */}

      {readingMode && (

        <>

          {generationError && (

            <div
              className="studio-inline-error"
              role="alert"
            >

              <AlertCircle size={19} />

              <span>{generationError}</span>

            </div>

          )}


          <section
            className="studio-reader-container"
            ref={resultRef}
            tabIndex={-1}
            aria-label="Generated lesson"
          >

            <LessonReader
              key={lesson.id}
              result={lesson}
            />

          </section>

        </>

      )}

    </div>

  );

}

export default LearningStudio;
