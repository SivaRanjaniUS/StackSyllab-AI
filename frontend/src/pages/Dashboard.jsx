import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  Sparkles,
  BookOpen,
  ClipboardCheck,
  Target,
  Layers,
  Upload,
  ArrowRight,
  ChartNoAxesCombined,
  GraduationCap,
  AlertCircle,
  RefreshCw,
  Clock,
} from 'lucide-react';

import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import AILoader from '../components/common/AILoader';

import { useAuth } from '../context/useAuth';

import {
  getDashboardSummary,
} from '../services/dashboardService';

import {
  getSavedLessonPath,
  getLearningTopicPath,
  getQuizTopicPath,
} from '../utils/learningNavigation';

import './Dashboard.css';


const quickActions = [
  {
    title: 'Learn a topic',
    description:
      'Generate content tailored to your learning style.',
    path: '/learning-studio',
    icon: Sparkles,
  },
  {
    title: 'Practice a concept',
    description:
      'Challenge yourself with personalized quizzes.',
    path: '/quiz-centre',
    icon: ClipboardCheck,
  },
  {
    title: 'Upload materials',
    description:
      'Learn using your own study documents.',
    path: '/knowledge-library',
    icon: Upload,
  },
  {
    title: 'My learning',
    description:
      'Revisit your lessons and learning history.',
    path: '/my-learning',
    icon: BookOpen,
  },
];


const recommendationLabels = {
  revisit: 'Revisit this concept',
  reinforce: 'Strengthen your understanding',
  challenge: 'Challenge yourself',
};


function formatLabel(value) {

  if (!value) return '';

  const label = value.replaceAll('_', ' ');

  return label.charAt(0).toUpperCase()
    + label.slice(1);

}


function formatDate(value) {

  return new Intl.DateTimeFormat(
    undefined,
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }
  ).format(new Date(value));

}


function formatScore(value) {

  if (value === null || value === undefined) {

    return '—';

  }

  return `${Number(value.toFixed(2))}%`;

}


// Learning overview cards

function LearningOverview({ stats }) {

  const items = [
    {
      label: 'Lessons generated',
      value: stats.lessons_generated,
      icon: BookOpen,
    },
    {
      label: 'Quizzes completed',
      value: stats.quizzes_completed,
      icon: ClipboardCheck,
    },
    {
      label: 'Average score',
      value: formatScore(stats.average_score),
      icon: Target,
    },
    {
      label: 'Topics practiced',
      value: stats.topics_practiced,
      icon: Layers,
    },
  ];

  return (

    <section
      className="dashboard-section"
      aria-labelledby="overview-title"
    >

      <div className="section-heading">

        <h2 id="overview-title">
          Learning overview
        </h2>

        <p>Your progress, at a glance.</p>

      </div>

      <div className="stats-grid">

        {items.map(item => {

          const Icon = item.icon;

          return (

            <Card
              key={item.label}
              className="stat-card"
            >

              <div
                className="dashboard-icon"
                aria-hidden="true"
              >
                <Icon size={22} />
              </div>

              <strong className="stat-value">
                {item.value}
              </strong>

              <span className="stat-label">
                {item.label}
              </span>

            </Card>

          );

        })}

      </div>

      <p className="dashboard-stat-note">

        Quiz statistics use your first attempt
        at each completed quiz.

      </p>

    </section>

  );

}


// Continue learning card

function ContinueLearning({ lesson }) {

  return (

    <section
      className="dashboard-section"
      aria-labelledby="continue-title"
    >

      <div className="section-heading">

        <h2 id="continue-title">
          Continue learning
        </h2>

        <p>Pick up where you left off.</p>

      </div>

      <Card className="continue-learning-card">

        <div
          className="dashboard-icon continue-icon"
          aria-hidden="true"
        >

          <BookOpen size={28} />

        </div>

        <div className="continue-learning-content">

          {lesson ? (

            <>

              <span className="dashboard-eyebrow">
                YOUR LATEST LESSON
              </span>

              <h3>{lesson.title}</h3>

              <div className="dashboard-tags">

                <span>{lesson.subject}</span>

                <span>
                  {formatLabel(lesson.skill_level)}
                </span>

                <span>
                  {formatLabel(lesson.content_type)}
                </span>

              </div>

              <p className="continue-date">

                <Clock size={14} />

                Saved {formatDate(lesson.created_at)}

              </p>

            </>

          ) : (

            <>

              <h3>Your learning journey starts here</h3>

              <p>
                Create your first personalized lesson
                and return to it whenever you need.
              </p>

            </>

          )}

        </div>

        <Link
          className="dashboard-link dashboard-link--primary"
          to={
            lesson
              ? getSavedLessonPath(lesson.id)
              : '/learning-studio'
          }
        >

          {lesson
            ? 'Open saved lesson'
            : 'Create my first lesson'}

          <ArrowRight size={17} />

        </Link>

      </Card>

    </section>

  );

}


// Quick action cards

function QuickActions() {

  return (

    <section
      className="dashboard-section"
      aria-labelledby="actions-title"
    >

      <div className="section-heading">

        <h2 id="actions-title">
          What would you like to do?
        </h2>

        <p>Choose your next learning activity.</p>

      </div>

      <div className="quick-actions-grid">

        {quickActions.map(action => {

          const Icon = action.icon;

          return (

            <Link
              key={action.path}
              to={action.path}
              className="quick-action-link"
            >

              <Card className="quick-action-card">

                <div className="quick-action-top">

                  <div className="dashboard-icon">
                    <Icon size={24} />
                  </div>

                  <ArrowRight
                    size={18}
                    aria-hidden="true"
                  />

                </div>

                <h3>{action.title}</h3>

                <p>{action.description}</p>

              </Card>

            </Link>

          );

        })}

      </div>

    </section>

  );

}


// Recent quiz performance chart

function QuizPerformance({ quizzes }) {

  return (

    <Card className="activity-card">

      <h2>Your learning activity</h2>

      {quizzes.length === 0 ? (

        <div className="dashboard-empty">

          <ChartNoAxesCombined
            size={44}
            strokeWidth={1.5}
          />

          <h3>Your progress starts here</h3>

          <p>
            Complete your first quiz to begin
            tracking your learning performance.
          </p>

          <Link
            to="/quiz-centre"
            className="dashboard-text-link"
          >

            Take your first quiz

            <ArrowRight size={16} />

          </Link>

        </div>

      ) : (

        <>

          <p className="dashboard-card-description">

            Recent first-attempt quiz scores

          </p>

          <div
            className="performance-chart"
            aria-hidden="true"
          >

            <div className="chart-axis">

              {[100, 75, 50, 25, 0].map(value => (

                <span key={value}>
                  {value}%
                </span>

              ))}

            </div>

            <div className="chart-main">

              <div className="chart-plot">

                <div className="chart-gridlines">

                  {[100, 75, 50, 25, 0].map(value => (

                    <span key={value} />

                  ))}

                </div>

                <div className="chart-bars">

                  {quizzes.map((quiz, index) => (

                    <div
                      key={quiz.attempt_id}
                      className="chart-column"
                    >

                      <div
                        className="chart-bar"
                        style={{
                          height:
                            `${quiz.score_percentage}%`,
                        }}
                        title={
                          `${quiz.title}: ${
                            formatScore(
                              quiz.score_percentage
                            )
                          }`
                        }
                      >

                        <span className="chart-bar-value">

                          {formatScore(
                            quiz.score_percentage
                          )}

                        </span>

                      </div>

                      <span className="chart-bar-label">

                        Q{index + 1}

                      </span>

                    </div>

                  ))}

                </div>

              </div>

            </div>

          </div>

          <div className="chart-legend">

            <span />

            First-attempt score

          </div>

          <div className="recent-quiz-list">

            {quizzes.map((quiz, index) => (

              <div
                key={quiz.attempt_id}
                className="recent-quiz-row"
              >

                <span className="recent-quiz-number">

                  Q{index + 1}

                </span>

                <div className="recent-quiz-details">

                  <strong>{quiz.title}</strong>

                  <small>

                    {quiz.subject}
                    {' · '}
                    {formatLabel(quiz.difficulty)}

                  </small>

                </div>

                <strong className="recent-quiz-score">

                  {formatScore(quiz.score_percentage)}

                </strong>

              </div>

            ))}

          </div>

          <p className="dashboard-stat-note">

            Scores reflect your first attempt
            at each quiz, rather than repeated attempts.

          </p>

        </>

      )}

    </Card>

  );

}


// Personalized learning recommendations

function Recommendations({
  recommendations,
  personalizationEnabled,
}) {

  return (

    <Card className="recommendation-card">

      <h2>Your next learning step</h2>

      {recommendations.length > 0 &&
      personalizationEnabled ? (

        <>

          <p className="dashboard-card-description">

            Based on your recent concept performance.

          </p>

          <div className="recommendation-list">

            {recommendations.map(item => (

              <div
                key={`${item.subject}-${item.concept}`}
                className="recommendation-item"
              >

                <span
                  className={
                    `recommendation-status ${
                      item.recommendation
                    }`
                  }
                >

                  {recommendationLabels[
                    item.recommendation
                  ] || 'Continue practising'}

                </span>

                <h3>{formatLabel(item.concept)}</h3>

                <p>

                  {item.subject}
                  {' · '}
                  {item.total_answered} answers

                </p>

                <div className="concept-accuracy-heading">

                  <span>Practice accuracy</span>

                  <strong>
                    {formatScore(item.accuracy)}
                  </strong>

                </div>

                <div
                  className="concept-accuracy-track"
                  role="progressbar"
                  aria-label={
                    `${item.concept} practice accuracy`
                  }
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={item.accuracy}
                >

                  <div
                    className="concept-accuracy-fill"
                    style={{
                      width: `${item.accuracy}%`,
                    }}
                  />

                </div>

                <div className="recommendation-actions">

                  <Link
                    to={getLearningTopicPath(
  item.subject,
  item.concept,
  item.recommendation
)}
                    className="dashboard-text-link"
                  >

                    Learn

                    <ArrowRight size={14} />

                  </Link>

                  <Link
                    to={getQuizTopicPath(
  item.subject,
  item.concept,
  item.recommendation
)}
                    className="dashboard-text-link"
                  >

                    Practice

                    <ArrowRight size={14} />

                  </Link>

                </div>

              </div>

            ))}

          </div>

        </>

      ) : (

        <div className="recommendation-empty">

          <div className="dashboard-icon">

            <Sparkles size={24} />

          </div>

          <h3>

            {personalizationEnabled
              ? 'Build your learning insights'
              : 'Learn at your own pace'}

          </h3>

          <p>

            {personalizationEnabled

              ? 'Keep practising to unlock recommendations based on your learning performance.'

              : 'Personalized recommendations are disabled. You can still explore lessons and practise any topic.'}

          </p>

          <Link
            to={
              personalizationEnabled
                ? '/quiz-centre'
                : '/learning-studio'
            }
            className="dashboard-text-link"
          >

            {personalizationEnabled
              ? 'Explore Quiz Centre'
              : 'Explore Learning Studio'}

            <ArrowRight size={16} />

          </Link>

        </div>

      )}

    </Card>

  );

}


// Main Dashboard component

function Dashboard() {

  const { user, token, logout } = useAuth();

  const [summary, setSummary] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  const [retryCount, setRetryCount] = useState(0);


  useEffect(() => {

    let active = true;

    async function loadDashboard() {

      setLoading(true);
      setError('');
      setSummary(null);

      try {

        const data = await getDashboardSummary(token);

        if (!active) return;

        setSummary(data);

      } catch (error) {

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
          'Unable to load your learning dashboard.'
        );

      } finally {

        if (active) {

          setLoading(false);

        }

      }

    }

    loadDashboard();

    return () => {

      active = false;

    };

  }, [token, logout, retryCount]);


  const firstName =
    user?.name?.trim().split(/\s+/)[0]
    || 'Learner';


  return (

    <div className="dashboard">

      {/* Welcome banner */}

      <section className="dashboard-hero">

        <div className="hero-content">

          <span className="dashboard-eyebrow">

            YOUR PERSONALIZED LEARNING SPACE

          </span>

          <h1>Welcome back, {firstName}!</h1>

          <p>

            Every concept you learn brings you
            closer to becoming the developer
            you want to be.

          </p>

          <div className="hero-learning-path">

            <GraduationCap size={18} />

            GenAI Python Full Stack

          </div>

          <div className="hero-actions">

            <Link
              to="/learning-studio"
              className="dashboard-link dashboard-link--primary"
            >

              <Sparkles size={18} />

              Start learning

              <ArrowRight size={16} />

            </Link>

            <Link
              to="/quiz-centre"
              className="dashboard-link dashboard-link--secondary"
            >

              Take a quiz

            </Link>

          </div>

        </div>

        <div
          className="hero-decoration"
          aria-hidden="true"
        >

          <div className="hero-orbit hero-orbit--outer" />

          <div className="hero-orbit hero-orbit--inner" />

          <div className="hero-symbol">

            <Layers size={76} strokeWidth={1.2} />

            <Sparkles
              size={30}
              className="hero-sparkle"
            />

          </div>

        </div>

      </section>


      {/* Dashboard loading state */}

      {loading && (

        <Card className="dashboard-loading">

          <AILoader
            title="Preparing your dashboard"
            message="Loading your lessons and learning progress."
          />

        </Card>

      )}


      {/* Dashboard error state */}

      {!loading && error && (

        <Card className="dashboard-error-state">

          <AlertCircle size={36} />

          <h2>Unable to load your progress</h2>

          <p role="alert">{error}</p>

          <Button
            variant="secondary"
            onClick={() =>
              setRetryCount(previous => previous + 1)
            }
          >

            <RefreshCw size={17} />

            Try again

          </Button>

        </Card>

      )}


      {/* Real learning statistics */}

      {!loading && !error && summary && (

        <>

          <LearningOverview stats={summary.stats} />

          <ContinueLearning
            lesson={summary.recent_lesson}
          />

        </>

      )}


      {/* Quick actions remain available during errors */}

      <QuickActions />


      {/* Learning activity and recommendations */}

      {!loading && !error && summary && (

        <div className="dashboard-bottom-grid">

          <QuizPerformance
            quizzes={summary.recent_quizzes}
          />

          <Recommendations
            recommendations={summary.recommendations}
            personalizationEnabled={
              summary.personalization_enabled
            }
          />

        </div>

      )}

    </div>

  );

}


export default Dashboard;