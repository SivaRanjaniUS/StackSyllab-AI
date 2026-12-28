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
} from 'lucide-react';

import Card from '../components/ui/Card';
import { useAuth } from '../context/useAuth';

import './Dashboard.css';

const stats = [
  {
    label: 'Lessons generated',
    value: '0',
    icon: BookOpen,
  },
  {
    label: 'Quizzes completed',
    value: '0',
    icon: ClipboardCheck,
  },
  {
    label: 'Average score',
    value: '—',
    icon: Target,
  },
  {
    label: 'Topics practiced',
    value: '0',
    icon: Layers,
  },
];

const quickActions = [
  {
    title: 'Learn a topic',
    description: 'Generate content tailored to your learning style.',
    icon: Sparkles,
    path: '/learning-studio',
  },
  {
    title: 'Practice a concept',
    description: 'Challenge yourself with personalized quizzes.',
    icon: ClipboardCheck,
    path: '/quiz-centre',
  },
  {
    title: 'Upload materials',
    description: 'Learn using your own study documents.',
    icon: Upload,
    path: '/knowledge-library',
  },
  {
    title: 'My learning',
    description: 'Revisit your lessons and learning history.',
    icon: BookOpen,
    path: '/my-learning',
  },
];

function Dashboard() {
  const { user } = useAuth();

  const firstName = user.name.trim().split(/\s+/)[0];

  return (
    <div className="dashboard">

      <section className="dashboard-hero">

        <div className="hero-content">

          <span className="eyebrow">
            YOUR PERSONALIZED LEARNING SPACE
          </span>

          <h1>Welcome back, {firstName}!</h1>

          <p>
            Every concept you learn brings you closer
            to becoming the developer you want to be.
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

        <div className="hero-decoration" aria-hidden="true">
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

      <section
        className="dashboard-section"
        aria-labelledby="overview-title"
      >
        <div className="section-heading">
          <h2 id="overview-title">Learning overview</h2>
          <p>Your progress, at a glance.</p>
        </div>

        <div className="stats-grid">

          {stats.map(stat => {
            const Icon = stat.icon;

            return (
              <Card
                key={stat.label}
                className="stat-card"
              >
                <div className="dashboard-icon">
                  <Icon size={22} aria-hidden="true" />
                </div>

                <strong className="stat-value">
                  {stat.value}
                </strong>

                <span className="stat-label">
                  {stat.label}
                </span>
              </Card>
            );
          })}

        </div>
      </section>

      <section
        className="dashboard-section"
        aria-labelledby="actions-title"
      >
        <div className="section-heading">
          <h2 id="actions-title">What would you like to do?</h2>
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
                      <Icon size={24} aria-hidden="true" />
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

      <div className="dashboard-bottom-grid">

        <Card className="activity-card">
          <h2>Your learning activity</h2>

          <div className="dashboard-empty">
            <ChartNoAxesCombined
              size={44}
              strokeWidth={1.5}
              aria-hidden="true"
            />

            <h3>Your progress starts here</h3>

            <p>
              Complete your first lesson or quiz
              to begin tracking your learning activity.
            </p>
          </div>
        </Card>

        <Card className="recommendation-card">
          <h2>Recommended next step</h2>

          <div className="dashboard-icon">
            <Sparkles size={24} aria-hidden="true" />
          </div>

          <h3>Start with a personalized lesson</h3>

          <p>
            Choose a topic and let your learning
            preferences guide your experience.
          </p>

          <Link
            to="/learning-studio"
            className="dashboard-text-link"
          >
            Explore Learning Studio
            <ArrowRight size={16} />
          </Link>
        </Card>

      </div>

    </div>
  );
}

export default Dashboard;