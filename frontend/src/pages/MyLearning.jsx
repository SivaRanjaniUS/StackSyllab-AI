import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  BookOpen,
  ClipboardCheck,
  Search,
  Trash2,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  Clock,
  GraduationCap,
  Play,
  History,
} from 'lucide-react';

import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';

import Button from '../components/ui/Button';
import ConfirmModal from '../components/ui/ConfirmModal';
import AILoader from '../components/common/AILoader';

import QuizPlayer from '../components/quiz/QuizPlayer';
import QuizResult from '../components/quiz/QuizResult';

import {
  getSavedLessons,
  deleteSavedLesson,
  getSavedQuizzes,
  getSavedQuiz,
  getQuizAttemptHistory,
  getSavedQuizAttempt,
} from '../services/myLearningService';

import {
  getSavedLessonPath,
} from '../utils/learningNavigation';

import './MyLearning.css';


// 1. Formatting utilities

function formatLabel(value) {
  if (!value) return '';

  const label = value.replaceAll('_', ' ');

  return label.charAt(0).toUpperCase() + label.slice(1);
}


function formatDate(value) {
  if (!value) return '';

  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}


function formatScore(value) {
  if (value === null || value === undefined) {
    return '—';
  }

  return `${Number(value.toFixed(2))}%`;
}


function matchesSearch(item, search) {
  const query = search.trim().toLowerCase();

  return [
    item.title,
    item.subject,
    item.topic,
  ].some(value =>
    String(value || '').toLowerCase().includes(query)
  );
}


// 2. Saved lesson card

function SavedLessonCard({ lesson, onDelete }) {
  return (
    <article className="ml-item-card">

      <div className="ml-card-top">

        <div className="ml-item-icon">
          <BookOpen size={22} />
        </div>

        <span className="ml-tag">
          {lesson.subject}
        </span>

      </div>

      <h3>{lesson.title}</h3>

      <p className="ml-item-topic">
        {lesson.topic}
      </p>

      <div className="ml-item-meta">

        <span>
          <GraduationCap size={15} />
          {formatLabel(lesson.skill_level)}
        </span>

        <span>
          {formatLabel(lesson.content_type)}
        </span>

      </div>

      <div className="ml-item-date">
        <Clock size={15} />
        {formatDate(lesson.created_at)}
      </div>

      <div className="ml-card-actions">

        <Link
          className="ml-text-link"
          to={getSavedLessonPath(lesson.id)}
        >
          Open lesson
          <ArrowRight size={17} />
        </Link>

        <button
          type="button"
          className="ml-delete-button"
          aria-label={`Delete ${lesson.title}`}
          title="Delete lesson"
          onClick={() => onDelete(lesson)}
        >
          <Trash2 size={19} />
        </button>

      </div>

    </article>
  );
}


// 3. Saved quiz card

function SavedQuizCard({
  quiz,
  onPractice,
  onHistory,
}) {
  return (
    <article className="ml-item-card">

      <div className="ml-card-top">

        <div className="ml-item-icon ml-quiz-icon">
          <ClipboardCheck size={22} />
        </div>

        <span className="ml-tag">
          {quiz.subject}
        </span>

      </div>

      <h3>{quiz.title}</h3>

      <p className="ml-item-topic">
        {quiz.topic}
      </p>

      <div className="ml-item-meta">

        <span>
          <GraduationCap size={15} />
          {formatLabel(quiz.difficulty)}
        </span>

        <span>
          {quiz.question_count} questions
        </span>

      </div>

      <div className="ml-item-date">
        <Clock size={15} />
        {formatDate(quiz.created_at)}
      </div>

      <div className="ml-score-section">

        <div className="ml-score-heading">

          <div>
            <span>Latest score</span>

            <strong>
              {formatScore(quiz.latest_score)}
            </strong>
          </div>

          <span>
            {quiz.attempt_count}{' '}
            {quiz.attempt_count === 1
              ? 'attempt'
              : 'attempts'}
          </span>

        </div>

        {quiz.latest_score !== null &&
          quiz.latest_score !== undefined && (

          <div
            className="ml-score-track"
            role="progressbar"
            aria-label="Latest quiz score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={quiz.latest_score}
          >
            <div
              className="ml-score-fill"
              style={{
                width: `${quiz.latest_score}%`,
              }}
            />
          </div>

        )}

        {quiz.attempt_count === 0 && (
          <p className="ml-not-attempted">
            Ready for your first practice.
          </p>
        )}

      </div>

      <div className="ml-card-actions ml-quiz-actions">

        <button
          type="button"
          className="ml-text-link"
          onClick={() => onPractice(quiz.id)}
        >
          <Play size={16} />

          {quiz.attempt_count > 0
            ? 'Practise again'
            : 'Start practice'}
        </button>

        {quiz.attempt_count > 0 && (

          <button
            type="button"
            className="ml-text-link ml-history-link"
            onClick={() => onHistory(quiz)}
          >
            <History size={17} />
            View attempts
          </button>

        )}

      </div>

    </article>
  );
}


// 4. Empty state

function EmptyState({ tab, searching, onClear }) {
  const isLessons = tab === 'lessons';

  const Icon = searching
    ? Search
    : isLessons
      ? BookOpen
      : ClipboardCheck;

  return (
    <section className="ml-empty-state">

      <div className="ml-empty-icon">
        <Icon size={32} />
      </div>

      <h2>
        {searching
          ? 'No matching results'
          : isLessons
            ? 'Your learning journey starts here'
            : 'Ready to test your knowledge?'}
      </h2>

      <p>
        {searching
          ? 'Try searching with a different title, subject or topic.'
          : isLessons
            ? 'Your generated lessons will appear here, ready whenever you want to revisit them.'
            : 'Your saved quizzes and practice attempts will appear here.'}
      </p>

      {searching ? (

        <Button
          variant="secondary"
          onClick={onClear}
        >
          Clear search
        </Button>

      ) : (

        <Link
          className="ml-primary-link"
          to={
            isLessons
              ? '/learning-studio'
              : '/quiz-centre'
          }
        >
          {isLessons
            ? 'Create your first lesson'
            : 'Create your first quiz'}

          <ArrowRight size={17} />
        </Link>

      )}

    </section>
  );
}


// 5. Main page

function MyLearning() {

  const { token, logout } = useAuth();

  const { showToast } = useToast();

  const [tab, setTab] = useState('lessons');

  const [search, setSearch] = useState('');

  const [lessons, setLessons] = useState([]);

  const [quizzes, setQuizzes] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);

  const [lessonToDelete, setLessonToDelete] =
    useState(null);

  const [deleting, setDeleting] = useState(false);

  const [actionLoading, setActionLoading] =
    useState(false);

  const [selectedQuiz, setSelectedQuiz] =
    useState(null);

  const [attempts, setAttempts] = useState([]);

  const [activeQuiz, setActiveQuiz] =
    useState(null);

  const [activeResult, setActiveResult] =
    useState(null);

  const [resultQuizId, setResultQuizId] =
    useState(null);


  // Retrieve saved learning records.

  useEffect(() => {

    let active = true;

    async function loadRecords() {

      setLoading(true);
      setError('');

      try {

        const [lessonData, quizData] =
          await Promise.all([
            getSavedLessons(token),
            getSavedQuizzes(token),
          ]);

        if (!active) return;

        setLessons(lessonData);
        setQuizzes(quizData);

      } catch (requestError) {

        if (!active) return;

        if (
          requestError.status === 401 ||
          requestError.status === 403
        ) {
          logout();
          return;
        }

        setError(
          requestError.message ||
          'Unable to load your learning history.'
        );

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadRecords();

    return () => {
      active = false;
    };

  }, [token, logout, refreshKey]);


  // Search the currently selected tab.

  const visibleLessons = lessons.filter(
    lesson => matchesSearch(lesson, search)
  );

  const visibleQuizzes = quizzes.filter(
    quiz => matchesSearch(quiz, search)
  );

  const visibleCount = tab === 'lessons'
    ? visibleLessons.length
    : visibleQuizzes.length;


  // Change tabs.

  function changeTab(nextTab) {

    setTab(nextTab);
    setSearch('');

  }


  // Handle action errors consistently.

  function handleActionError(requestError, fallback) {

    if (
      requestError.status === 401 ||
      requestError.status === 403
    ) {
      logout();
      return;
    }

    showToast(
      requestError.message || fallback,
      'error'
    );

  }


  // Delete a saved lesson.

  async function handleDeleteLesson() {

    if (!lessonToDelete || deleting) return;

    const lessonId = lessonToDelete.id;

    setDeleting(true);
    setLessonToDelete(null);

    try {

      await deleteSavedLesson(lessonId, token);

      setLessons(previous =>
        previous.filter(
          lesson => lesson.id !== lessonId
        )
      );

      setQuizzes(previous =>
        previous.map(quiz =>
          quiz.lesson_id === lessonId
            ? { ...quiz, lesson_id: null }
            : quiz
        )
      );

      showToast(
        'Your lesson has been deleted.',
        'success'
      );

    } catch (requestError) {

      handleActionError(
        requestError,
        'Unable to delete your lesson.'
      );

    } finally {

      setDeleting(false);

    }

  }


  // Open the attempt history of a saved quiz.

  async function handleViewHistory(quiz) {

    if (actionLoading) return;

    setActionLoading(true);

    try {

      const history = await getQuizAttemptHistory(
        quiz.id,
        token
      );

      setAttempts(history);
      setSelectedQuiz(quiz);

    } catch (requestError) {

      handleActionError(
        requestError,
        'Unable to retrieve your quiz attempts.'
      );

    } finally {

      setActionLoading(false);

    }

  }


  // Open a previously completed attempt.

  async function handleViewAttempt(
    attemptId,
    quizId
  ) {

    if (actionLoading) return;

    setActionLoading(true);

    try {

      const result = await getSavedQuizAttempt(
        attemptId,
        token
      );

      setResultQuizId(quizId);
      setActiveResult(result);

    } catch (requestError) {

      handleActionError(
        requestError,
        'Unable to retrieve your practice result.'
      );

    } finally {

      setActionLoading(false);

    }

  }


  // Practise an existing quiz without AI generation.

  async function handlePractice(quizId) {

    if (actionLoading) return;

    setActionLoading(true);

    try {

      const quiz = await getSavedQuiz(
        quizId,
        token
      );

      setActiveResult(null);
      setResultQuizId(null);
      setSelectedQuiz(null);
      setAttempts([]);
      setActiveQuiz(quiz);

    } catch (requestError) {

      handleActionError(
        requestError,
        'Unable to open your saved quiz.'
      );

    } finally {

      setActionLoading(false);

    }

  }


  // Return to the updated quiz history.

  function handleQuizExit() {

    setActiveQuiz(null);
    setActiveResult(null);
    setResultQuizId(null);
    setSelectedQuiz(null);
    setAttempts([]);
    setTab('quizzes');

    setRefreshKey(previous => previous + 1);

  }


  // Return from a historical answer review.

  function handleResultExit() {

    setActiveResult(null);
    setResultQuizId(null);

  }


  // Display an active practice session.

  if (activeQuiz) {

    return (
      <QuizPlayer
        key={activeQuiz.id}
        quiz={activeQuiz}
        onExit={handleQuizExit}
        exitLabel="Back to My Learning"
      />
    );

  }


  // Display a saved practice result.

  if (activeResult) {

    return (
      <div className="my-learning-page">

        {actionLoading ? (

          <AILoader
            title="Opening your quiz"
            message="Retrieving your saved questions."
          />

        ) : (

          <QuizResult
            key={activeResult.id}
            result={activeResult}
            onRetry={() =>
              handlePractice(resultQuizId)
            }
            onExit={handleResultExit}
            exitLabel="Back to My Learning"
          />

        )}

      </div>
    );

  }


  // Display attempt history for a selected quiz.

  if (selectedQuiz) {

    return (
      <div className="my-learning-page">

        <button
          type="button"
          className="ml-back-link"
          disabled={actionLoading}
          onClick={() => {
            setSelectedQuiz(null);
            setAttempts([]);
          }}
        >
          <ArrowLeft size={18} />
          Back to My Learning
        </button>

        <header className="ml-page-heading">

          <span className="ml-eyebrow">
            YOUR PRACTICE HISTORY
          </span>

          <h1>{selectedQuiz.title}</h1>

          <p>
            Revisit your previous attempts and
            review your understanding.
          </p>

        </header>

        {actionLoading ? (

          <AILoader
            title="Opening your result"
            message="Retrieving your saved practice attempt."
          />

        ) : (

          <section className="ml-attempt-list">

            {attempts.length === 0 && (
              <p>No completed attempts yet.</p>
            )}

            {attempts.map((attempt, index) => (

              <article
                className="ml-attempt-card"
                key={attempt.id}
              >

                <div className="ml-attempt-info">

                  <h3>
                    Attempt {attempts.length - index}
                  </h3>

                  <span>
                    {formatDate(attempt.submitted_at)}
                  </span>

                  <span>
                    {attempt.correct_count} of{' '}
                    {attempt.total_questions} correct
                  </span>

                </div>

                <strong className="ml-attempt-score">
                  {formatScore(
                    attempt.score_percentage
                  )}
                </strong>

                <Button
                  variant="secondary"
                  onClick={() =>
                    handleViewAttempt(
                      attempt.id,
                      selectedQuiz.id
                    )
                  }
                >
                  Review answers
                  <ArrowRight size={16} />
                </Button>

              </article>

            ))}

          </section>

        )}

      </div>
    );

  }


  // Main My Learning interface.

  return (
    <div className="my-learning-page">

      <header className="ml-page-heading">

        <span className="ml-eyebrow">
          YOUR LEARNING JOURNEY
        </span>

        <h1>My Learning</h1>

        <p>
          Revisit your lessons, review your quizzes
          and continue building your knowledge.
        </p>

      </header>

      <div
        className="ml-tabs"
        role="group"
        aria-label="Learning history category"
      >

        <button
          type="button"
          className={
            `ml-tab ${tab === 'lessons'
              ? 'ml-tab-active'
              : ''}`
          }
          aria-pressed={tab === 'lessons'}
          disabled={actionLoading || deleting}
          onClick={() => changeTab('lessons')}
        >
          <BookOpen size={19} />

          Saved Lessons

          {!loading && !error && (
            <span className="ml-tab-count">
              {lessons.length}
            </span>
          )}
        </button>

        <button
          type="button"
          className={
            `ml-tab ${tab === 'quizzes'
              ? 'ml-tab-active'
              : ''}`
          }
          aria-pressed={tab === 'quizzes'}
          disabled={actionLoading || deleting}
          onClick={() => changeTab('quizzes')}
        >
          <ClipboardCheck size={19} />

          Quiz History

          {!loading && !error && (
            <span className="ml-tab-count">
              {quizzes.length}
            </span>
          )}
        </button>

      </div>

      {loading || actionLoading ? (

        <AILoader
          title="Opening your learning history"
          message="Retrieving your saved learning content."
        />

      ) : error ? (

        <section
          className="ml-error-state"
          role="alert"
        >

          <AlertCircle size={28} />

          <h2>Unable to load your learning history</h2>

          <p>{error}</p>

          <Button
            variant="secondary"
            onClick={() =>
              setRefreshKey(previous => previous + 1)
            }
          >
            <RefreshCw size={17} />
            Try again
          </Button>

        </section>

      ) : (

        <>

          <div className="ml-toolbar">

            <div className="ml-search">

              <Search size={19} />

              <input
                type="search"
                aria-label="Search learning history"
                placeholder="Search by title, subject or topic..."
                value={search}
                onChange={event =>
                  setSearch(event.target.value)
                }
              />

            </div>

            <span className="ml-record-count">

              {visibleCount}{' '}

              {tab === 'lessons'
                ? visibleCount === 1
                  ? 'saved lesson'
                  : 'saved lessons'
                : visibleCount === 1
                  ? 'saved quiz'
                  : 'saved quizzes'}

            </span>

          </div>

          {deleting ? (

            <AILoader
              title="Deleting your lesson"
              message="Updating your saved learning content."
            />

          ) : visibleCount === 0 ? (

            <EmptyState
              tab={tab}
              searching={Boolean(search.trim())}
              onClear={() => setSearch('')}
            />

          ) : (

            <section className="ml-card-grid">

              {tab === 'lessons' ? (

                visibleLessons.map(lesson => (

                  <SavedLessonCard
                    key={lesson.id}
                    lesson={lesson}
                    onDelete={setLessonToDelete}
                  />

                ))

              ) : (

                visibleQuizzes.map(quiz => (

                  <SavedQuizCard
                    key={quiz.id}
                    quiz={quiz}
                    onPractice={handlePractice}
                    onHistory={handleViewHistory}
                  />

                ))

              )}

            </section>

          )}

        </>

      )}

      <ConfirmModal
        open={Boolean(lessonToDelete)}
        title="Delete this lesson?"
        message={
          `“${lessonToDelete?.title || ''}” will be ` +
          'permanently removed from your saved lessons. ' +
          'Your associated quizzes and practice attempts ' +
          'will remain available.'
        }
        confirmText="Delete lesson"
        danger={true}
        onCancel={() => setLessonToDelete(null)}
        onConfirm={handleDeleteLesson}
      />

    </div>
  );

}

export default MyLearning;