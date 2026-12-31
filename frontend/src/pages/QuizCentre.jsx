import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

import {
  ClipboardCheck,
  Sparkles,
  GraduationCap,
  AlertCircle,
  SlidersHorizontal,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
  ListChecks,
  Layers,
  BookOpen,
} from 'lucide-react';

import {
  readLearningNavigation,
  getRecommendedLevel,
} from '../utils/learningNavigation';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

import Button from '../components/ui/Button';
import AILoader from '../components/common/AILoader';

import { getLearningCatalog } from '../services/learningService';
import { getProfile } from '../services/profileService';
import { generateQuiz } from '../services/quizService';

import QuizPlayer from '../components/quiz/QuizPlayer';
import AdaptiveDifficulty from '../components/quiz/AdaptiveDifficulty';

import { useAdaptiveDifficulty } from '../hooks/useAdaptiveDifficulty';

import {
  DEFAULT_QUIZ_REQUEST,
  DIFFICULTY_LABELS,
  QUIZ_DIFFICULTY_OPTIONS,
  QUESTION_COUNT_OPTIONS,
  QUESTION_STYLE_OPTIONS,
} from '../constants/quizOptions';

import './QuizCentre.css';
import './AdaptiveDifficulty.css';


function QuizCentre() {

  const location = useLocation();

  const navigation = readLearningNavigation(
    location.search
  );

  return (

    <QuizCentreContent
      key={location.key}
      incomingLesson={location.state?.sourceLesson}
      incomingSubject={navigation.subject}
      incomingTopic={navigation.topic}
      incomingRecommendation={navigation.recommendation}
    />

  );

}


function QuizCentreContent({
  incomingLesson,
  incomingSubject,
  incomingTopic,
  incomingRecommendation,
}) {

  const { token, logout } = useAuth();
  const { showToast } = useToast();

  const [sourceLesson, setSourceLesson] = useState(() => {

    if (
      Number.isInteger(incomingLesson?.id) &&
      incomingLesson.id > 0 &&
      typeof incomingLesson.subject === 'string' &&
      typeof incomingLesson.topic === 'string'
    ) {
      return incomingLesson;
    }

    return null;

  });

  const [catalog, setCatalog] = useState(null);
  const [profile, setProfile] = useState(null);

  const [form, setForm] = useState(() => ({
  ...DEFAULT_QUIZ_REQUEST,

  subject:
    sourceLesson?.subject ||
    incomingSubject ||
    '',

  topic:
    sourceLesson?.topic ||
    incomingTopic ||
    '',
}));

  const [initialLoading, setInitialLoading] = useState(true);
  const [initialError, setInitialError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [recommendationActive, setRecommendationActive] =
  useState(Boolean(
    incomingRecommendation && !incomingLesson
  ));

  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [quiz, setQuiz] = useState(null);

  const [performanceRefreshKey, setPerformanceRefreshKey] =
    useState(0);

  const requestInProgress = useRef(false);


  // Load subjects and learner profile

  useEffect(() => {

    let active = true;

    async function loadQuizCentre() {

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

const availableSubjects = Object.values(
  catalogData.subject_categories || {}
).flat();

setForm(previous => ({

  ...previous,

  subject: availableSubjects.includes(
    previous.subject
  )
    ? previous.subject
    : '',

}));

      } catch (error) {

        if (!active) return;

        if (error.status === 401 || error.status === 403) {
          logout();
          return;
        }

        setInitialError(
          error.message || 'Unable to load your Quiz Centre.'
        );

      } finally {

        if (active) {
          setInitialLoading(false);
        }

      }

    }

    loadQuizCentre();

    return () => {
      active = false;
    };

  }, [token, logout, retryCount]);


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

  const profileLevel =
    profile?.skill_level || 'beginner';

  const selectedSubject =
    sourceLesson?.subject || form.subject;

  const selectedTopic =
    sourceLesson?.topic || form.topic;

  const hasTopic = Boolean(
    selectedSubject &&
    selectedTopic.trim().length >= 2
  );

  const hasDashboardRecommendation = Boolean(

  recommendationActive &&

  personalized &&

  !sourceLesson &&

  hasTopic &&

  selectedSubject === incomingSubject &&

  selectedTopic.trim() === incomingTopic.trim()

);


const dashboardDifficulty =
  hasDashboardRecommendation
    ? getRecommendedLevel(
        profileLevel,
        incomingRecommendation
      )
    : null;


const dashboardRecommendationApplied = Boolean(

  dashboardDifficulty &&

  form.difficulty === 'automatic'

);


const dashboardRecommendationMessages = {

  revisit:
    'Based on your concept practice, we suggest revisiting this topic at a comfortable difficulty.',

  reinforce:
    'Based on your concept practice, we suggest practising this topic at your current level.',

  challenge:
    'Based on your concept practice, we suggest practising at a more challenging level, where possible.',

};


  // Retrieve adaptive difficulty only when appropriate.

  const {
    recommendation,
    loading: recommendationLoading,
    error: recommendationError,
  } = useAdaptiveDifficulty({
    subject: selectedSubject,
    topic: selectedTopic,
    token,
    enabled: Boolean(
  personalized &&
  form.difficulty === 'automatic' &&
  !dashboardRecommendationApplied &&
  !initialLoading &&
  !initialError &&
  !generating &&
  !quiz
),
    onUnauthorized: logout,
    refreshKey: performanceRefreshKey,
  });


  // Determine the difficulty label displayed in the summary.

  let difficultyLabel;

if (form.difficulty !== 'automatic') {

  difficultyLabel =
    DIFFICULTY_LABELS[form.difficulty];

} else if (!personalized) {

  difficultyLabel =
    DIFFICULTY_LABELS.beginner;

} else if (dashboardRecommendationApplied) {

  difficultyLabel =
    `${DIFFICULTY_LABELS[dashboardDifficulty]} · Recommended`;

} else if (recommendationLoading) {

  difficultyLabel = 'Checking difficulty...';

} else if (
  recommendation &&
  recommendation.personalization_enabled
) {

  difficultyLabel =
    DIFFICULTY_LABELS[
      recommendation.recommended_difficulty
    ] || 'Automatic difficulty';

} else {

  difficultyLabel = 'Automatic difficulty';

}


  const questionStyleLabel =
    QUESTION_STYLE_OPTIONS.find(
      option => option.value === form.question_style
    )?.label || 'Smart mix';


  // Reset customization

  function resetCustomization() {

    setForm(previous => ({
      ...previous,
      difficulty: DEFAULT_QUIZ_REQUEST.difficulty,
      question_count: DEFAULT_QUIZ_REQUEST.question_count,
      question_style: DEFAULT_QUIZ_REQUEST.question_style,
      personalize: DEFAULT_QUIZ_REQUEST.personalize,
    }));

    setGenerationError('');

    setPerformanceRefreshKey(previous => previous + 1);

  }


  // Switch from lesson-based quiz to independent quiz

  function clearSourceLesson() {

    setSourceLesson(null);

    setForm(previous => ({
      ...previous,
      subject: '',
      topic: '',
    }));

    setGenerationError('');

  }


  // Return to configuration and refresh performance.

  function handleQuizExit() {

    setQuiz(null);

    setPerformanceRefreshKey(previous => previous + 1);

  }


  // Generate quiz through the backend API

  async function handleGenerateQuiz(event) {

    event.preventDefault();

    if (requestInProgress.current) return;

    const subject = form.subject;
    const topic = form.topic.trim();

    if (!sourceLesson && (!subject || topic.length < 2)) {

      setGenerationError(
        'Please select a subject and enter a valid topic.'
      );

      return;

    }

    const quizSettings = {

  // Use the Dashboard recommendation when applicable.
  // Otherwise preserve the existing difficulty mode.

  difficulty: dashboardRecommendationApplied
    ? dashboardDifficulty
    : form.difficulty,

  question_count: form.question_count,

  question_style: form.question_style,

  personalize: personalized,

};

    const requestData = sourceLesson

      ? {
          ...quizSettings,
          lesson_id: sourceLesson.id,
        }

      : {
          ...quizSettings,
          subject,
          topic,
        };

    requestInProgress.current = true;

    setGenerating(true);
    setGenerationError('');

    try {

      const result = await generateQuiz(
        requestData,
        token
      );

      setQuiz(result);
setRecommendationActive(false);

      showToast(
        'Your quiz is ready!',
        'success'
      );

    } catch (error) {

      if (error.status === 401 || error.status === 403) {

        logout();
        return;

      }

      setGenerationError(
        error.message ||
        'Unable to prepare your quiz. Please try again.'
      );

    } finally {

      requestInProgress.current = false;

      setGenerating(false);

    }

  }


  // Initial loading state

  if (initialLoading) {

    return (
      <div className="quiz-centre-loading">

        <AILoader
          title="Preparing your Quiz Centre"
          message="Loading your subjects and learning preferences."
        />

      </div>
    );

  }


  // Initial error state

  if (initialError) {

    return (
      <div className="quiz-centre-error">

        <AlertCircle size={36} />

        <h2>Unable to load Quiz Centre</h2>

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


  // AI generation loading state

  if (generating) {

    return (
      <div className="quiz-centre-loading">

        <AILoader
          title={
            personalized
              ? 'Preparing your personalized quiz'
              : 'Preparing your quiz'
          }
          message={
            sourceLesson
              ? 'Creating questions based on your saved lesson.'
              : 'Creating questions to help you practise and strengthen your understanding.'
          }
        />

      </div>
    );

  }


  // Interactive Quiz Player

  if (quiz) {

    return (
      <div className="quiz-centre">

        <QuizPlayer
          key={quiz.id}
          quiz={quiz}
          onExit={handleQuizExit}
        />

      </div>
    );

  }


  // Quiz configuration page

  return (

    <div className="quiz-centre">

      {/* Hero banner */}

      <section className="quiz-hero">

        <div className="quiz-hero-content">

          <span className="quiz-eyebrow">
            PRACTICE. REFLECT. IMPROVE.
          </span>

          <h1>Quiz Centre</h1>

          <p>
            Put your knowledge into practice,
            one question at a time.
          </p>

        </div>

        <div
          className="quiz-hero-art"
          aria-hidden="true"
        >

          <ClipboardCheck
            size={76}
            strokeWidth={1.2}
          />

          <Sparkles
            size={30}
            className="quiz-hero-sparkle"
          />

        </div>

      </section>


      {/* Quiz configuration form */}

      <form
        className="quiz-form"
        onSubmit={handleGenerateQuiz}
      >

        <div className="quiz-form-heading">

          <h2>
            {sourceLesson
              ? 'Practise what you have learned'
              : 'What would you like to practise?'}
          </h2>

          <p>
            {sourceLesson
              ? 'Prepare an assessment based on your saved lesson.'
              : 'Choose a subject and topic to create your next assessment.'}
          </p>

        </div>


        {/* Selected lesson */}

        {sourceLesson && (

          <section className="quiz-source-lesson">

            <div className="quiz-source-icon">

              <BookOpen size={25} />

            </div>

            <div className="quiz-source-details">

              <span className="quiz-source-label">
                BASED ON YOUR LESSON
              </span>

              <h3>{sourceLesson.title}</h3>

              <p>
                Questions will focus on concepts
                covered in this saved lesson.
              </p>

              <button
                type="button"
                className="quiz-source-switch"
                onClick={clearSourceLesson}
              >
                Switch to a different topic
              </button>

            </div>

          </section>

        )}


        <fieldset className="quiz-fields">

          {/* Subject and topic */}

          <div className="quiz-input-grid">

            <div className="quiz-field">

              <label htmlFor="quiz-subject">
                <span>01</span> Choose your subject
              </label>

              <select
                id="quiz-subject"
                value={form.subject}
                required
                disabled={Boolean(sourceLesson)}
                onChange={event =>
                  updateField(
                    'subject',
                    event.target.value
                  )
                }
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


            <div className="quiz-field">

              <label htmlFor="quiz-topic">
                <span>02</span> Enter your topic
              </label>

              <input
                id="quiz-topic"
                type="text"
                placeholder="e.g. Lists, functions, recursion"
                value={form.topic}
                minLength={2}
                maxLength={200}
                required
                readOnly={Boolean(sourceLesson)}
                onChange={event =>
                  updateField(
                    'topic',
                    event.target.value
                  )
                }
              />

            </div>

          </div>


          {/* Personalization summary */}

          <div className="quiz-personalization">

            <div className="quiz-personalization-title">

              {personalized
                ? <CheckCircle2 size={21} />
                : <GraduationCap size={21} />
              }

              <strong>
                {personalized
                  ? 'Personalized for you'
                  : 'Standard quiz experience'}
              </strong>

            </div>

            <p>
              {personalized
                ? 'Your saved learning preferences and practice history will help shape this quiz.'
                : 'Your selected quiz settings will be used without personalization.'}
            </p>

            <div className="quiz-profile-tags">

              <span>
                <ListChecks size={16} />
                {form.question_count} questions
              </span>

              <span>
                <GraduationCap size={16} />
                {difficultyLabel}
              </span>

              <span>
                <Layers size={16} />
                {questionStyleLabel}
              </span>

            </div>


            {/* Adaptive difficulty recommendation */}

{dashboardRecommendationApplied ? (

  <p className="quiz-field-hint" role="status">

    <strong>Recommended for you: </strong>

    {dashboardRecommendationMessages[
      incomingRecommendation
    ]}

    {' You can change the suggested difficulty below.'}

  </p>

) : (

  <AdaptiveDifficulty
    personalized={personalized}
    selectedDifficulty={form.difficulty}
    profileLevel={profileLevel}
    recommendation={
      recommendation?.personalization_enabled
        ? recommendation
        : null
    }
    loading={recommendationLoading}
    error={
      recommendationError ||
      Boolean(
        recommendation &&
        !recommendation.personalization_enabled
      )
    }
    hasTopic={hasTopic}
  />

)}

          </div>


          {/* Optional customization */}

          <div className="quiz-customization">

            <button
              type="button"
              className="quiz-customize-trigger"
              aria-expanded={customizeOpen}
              aria-controls="quiz-custom-options"
              onClick={() =>
                setCustomizeOpen(previous => !previous)
              }
            >

              <SlidersHorizontal size={19} />

              <span>Customize your quiz</span>

              <span className="quiz-optional">
                Optional
              </span>

              <ChevronDown
                size={19}
                className={
                  customizeOpen ? 'chevron-open' : ''
                }
              />

            </button>


            <div
              id="quiz-custom-options"
              className="quiz-custom-options"
              hidden={!customizeOpen}
            >

              <div className="quiz-custom-grid">

                {/* Difficulty */}

                <div className="quiz-field">

                  <label htmlFor="quiz-difficulty">
                    Difficulty level
                  </label>

                  <select
                    id="quiz-difficulty"
                    value={form.difficulty}
                    onChange={event =>
                      updateField(
                        'difficulty',
                        event.target.value
                      )
                    }
                  >

                    {QUIZ_DIFFICULTY_OPTIONS.map(option => (

                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.value === 'automatic' &&
 hasDashboardRecommendation

  ? `Automatic (recommended: ${dashboardDifficulty})`

  : option.label}
                      </option>

                    ))}

                  </select>

                  <small className="quiz-field-hint">

  {form.difficulty === 'automatic'

    ? hasDashboardRecommendation

      ? 'Uses the difficulty suggested by your Dashboard concept recommendation.'

      : 'Uses your learning profile and recent quiz performance when personalization is enabled.'

    : QUIZ_DIFFICULTY_OPTIONS.find(
        option =>
          option.value === form.difficulty
      )?.description}

</small>

                </div>


                {/* Question count */}

                <fieldset className="quiz-count-fieldset">

                  <legend>Number of questions</legend>

                  <div className="quiz-count-options">

                    {QUESTION_COUNT_OPTIONS.map(count => (

                      <label
                        key={count}
                        className={
                          `quiz-count-option ${
                            form.question_count === count
                              ? 'selected'
                              : ''
                          }`
                        }
                      >

                        <input
                          type="radio"
                          name="quiz-question-count"
                          value={count}
                          checked={form.question_count === count}
                          onChange={() =>
                            updateField('question_count', count)
                          }
                        />

                        <span>{count}</span>

                      </label>

                    ))}

                  </div>

                  <small className="quiz-field-hint">
                    Choose how much you would like to practise.
                  </small>

                </fieldset>

              </div>


              {/* Question style */}

              <div className="quiz-field">

                <label htmlFor="quiz-question-style">
                  Question style
                </label>

                <select
                  id="quiz-question-style"
                  value={form.question_style}
                  onChange={event =>
                    updateField(
                      'question_style',
                      event.target.value
                    )
                  }
                >

                  {QUESTION_STYLE_OPTIONS.map(option => (

                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>

                  ))}

                </select>

                <small className="quiz-field-hint">

                  {QUESTION_STYLE_OPTIONS.find(
                    option => option.value === form.question_style
                  )?.description}

                </small>

              </div>


              {/* Personalization preference */}

              <label className="quiz-personalization-checkbox">

                <input
                  type="checkbox"
                  checked={personalized}
                  disabled={!profile?.personalization_enabled}
                  onChange={event =>
                    updateField(
                      'personalize',
                      event.target.checked
                    )
                  }
                />

                <span>

                  <strong>Use my learning preferences</strong>

                  <small>

                    {!profile?.personalization_enabled
                      ? 'Personalization is disabled in your learning profile.'
                      : 'Tailor this quiz to your saved learning preferences and practice history.'}

                  </small>

                </span>

              </label>


              {/* Reset customization */}

              <button
                type="button"
                className="quiz-reset-button"
                onClick={resetCustomization}
              >
                Reset to recommended settings
              </button>

            </div>

          </div>

        </fieldset>


        {/* Generation error */}

        {generationError && (

          <div
            className="quiz-generation-error"
            role="alert"
          >

            <AlertCircle size={20} />

            <div>

              <strong>We couldn't prepare your quiz</strong>

              <p>{generationError}</p>

            </div>

          </div>

        )}


        {/* Generate button */}

        <Button
          type="submit"
          className="quiz-generate-button"
          disabled={
            generating ||
            (
              !sourceLesson &&
              (
                !form.subject ||
                form.topic.trim().length < 2
              )
            )
          }
        >

          <Sparkles size={20} />

          Generate my quiz

          <ArrowRight size={18} />

        </Button>


        {/* AI accuracy disclosure */}

        <p className="quiz-accuracy-note">

          <AlertCircle size={16} />

          <span>
            AI-generated questions may contain inaccuracies.
            Use quizzes to support your learning.
          </span>

        </p>

      </form>

    </div>

  );

}

export default QuizCentre;