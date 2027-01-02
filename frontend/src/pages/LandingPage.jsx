
import { Link } from 'react-router-dom';

import {
  ArrowRight,
  BookOpen,
  Brain,
  Files,
  ChartNoAxesCombined,
  Sparkles,
  GraduationCap,
  Code2,
  Database,
  Layers,
  CheckCircle2,
} from 'lucide-react';

import BrandLogo from '../components/common/BrandLogo';
import ThemeToggle from '../components/common/ThemeToggle';

import { useAuth } from '../context/useAuth';

import './LandingPage.css';


const FEATURES = [
  {
    icon: BookOpen,
    title: 'Personalized learning',
    description:
      'Explore AI-generated lessons tailored to your skill level, learning goals and preferred teaching style.',
  },
  {
    icon: Brain,
    title: 'Adaptive quizzes',
    description:
      'Practice at a difficulty that adapts to your performance and strengthens your understanding.',
  },
  {
    icon: Files,
    title: 'Your study materials',
    description:
      'Upload your learning documents and generate content grounded in your own study materials.',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Track your progress',
    description:
      'Discover your strengths, revisit challenging concepts and build confidence as you learn.',
  },
];


const LEARNING_STEPS = [
  {
    number: '01',
    title: 'Make it yours',
    description:
      'Set your learning goals, skill level and teaching preferences.',
  },
  {
    number: '02',
    title: 'Learn and practice',
    description:
      'Generate personalized lessons and reinforce your knowledge with quizzes.',
  },
  {
    number: '03',
    title: 'Grow with confidence',
    description:
      'Review your progress and discover what to learn next.',
  },
];


const SUBJECT_AREAS = [
  {
    icon: Code2,
    label: 'Frontend Development',
  },
  {
    icon: Layers,
    label: 'Backend Development',
  },
  {
    icon: Database,
    label: 'Databases',
  },
  {
    icon: Brain,
    label: 'AI & Machine Learning',
  },
  {
    icon: Sparkles,
    label: 'Generative AI',
  },
];


function LandingPage() {

  const { isAuthenticated } = useAuth();

  const startPath = isAuthenticated
    ? '/dashboard'
    : '/register';

  return (

    <div className="landing-page">

      {/* Navigation */}

      <header className="landing-header">

        <nav
          className="landing-nav landing-container"
          aria-label="Main navigation"
        >

          <a
  href="#hero"
  className="landing-brand-link"
  aria-label="StackSyllab AI — back to top"
>
  <BrandLogo compact />
</a>

          <div className="landing-nav-links">

            <a href="#features">Features</a>

            <a href="#how-it-works">
              How it works
            </a>

          </div>

          <div className="landing-nav-actions">

            <ThemeToggle compact />

            {!isAuthenticated && (

              <Link
                className="landing-sign-in"
                to="/login"
              >
                Sign in
              </Link>

            )}

            <Link
              className="landing-button landing-button--primary landing-nav-cta"
              to={startPath}
            >
              {isAuthenticated
                ? 'Dashboard'
                : 'Get started'}
            </Link>

          </div>

        </nav>

      </header>


      <main>

        {/* Hero */}

        <section
  className="landing-hero"
  id="hero"
>

          <div className="landing-container landing-hero-inner">

            <div className="landing-eyebrow">

              <Sparkles size={15} />

              Built for GenAI Python Full Stack learners

            </div>

            <h1>

              Your learning. Your pace.

              <span>Powered by AI.</span>

            </h1>

            <p className="landing-hero-description">

              Personalized lessons, adaptive quizzes and
              your own study materials — all in one
              intelligent learning workspace.

            </p>

            <div className="landing-hero-actions">

              <Link
                className="landing-button landing-button--primary"
                to={startPath}
              >

                {isAuthenticated
                  ? 'Continue learning'
                  : 'Start learning free'}

                <ArrowRight size={18} />

              </Link>

              <Link
                className="landing-button landing-button--secondary"
                to="/explore"
              >

                <BookOpen size={18} />

                Explore as guest

              </Link>

            </div>

            <p className="landing-guest-note">

              <CheckCircle2 size={15} />

              Explore without creating an account.

            </p>

            <div className="landing-subjects">

              {SUBJECT_AREAS.map(({ icon: Icon, label }) => (

                <div
                  className="landing-subject"
                  key={label}
                >

                  <Icon size={16} />

                  <span>{label}</span>

                </div>

              ))}

            </div>

          </div>

        </section>


        {/* Features */}

        <section
          className="landing-section landing-container"
          id="features"
        >

          <div className="landing-section-heading">

            <span className="landing-section-label">
              YOUR LEARNING WORKSPACE
            </span>

            <h2>Everything you need to grow.</h2>

            <p>
              Learn, practice and progress in one place.
            </p>

          </div>

          <div className="landing-feature-grid">

            {FEATURES.map(({
              icon: Icon,
              title,
              description,
            }) => (

              <article
                className="landing-feature-card"
                key={title}
              >

                <div className="landing-feature-icon">

                  <Icon size={26} />

                </div>

                <h3>{title}</h3>

                <p>{description}</p>

              </article>

            ))}

          </div>

        </section>


        {/* How it works */}

        <section
          className="landing-section landing-steps-section"
          id="how-it-works"
        >

          <div className="landing-container">

            <div className="landing-section-heading">

              <span className="landing-section-label">
                SIMPLE BY DESIGN
              </span>

              <h2>Your journey starts here.</h2>

              <p>
                Three steps towards a more personal
                learning experience.
              </p>

            </div>

            <div className="landing-steps-grid">

              {LEARNING_STEPS.map(step => (

                <article
                  className="landing-step"
                  key={step.number}
                >

                  <span className="landing-step-number">
                    {step.number}
                  </span>

                  <h3>{step.title}</h3>

                  <p>{step.description}</p>

                </article>

              ))}

            </div>

          </div>

        </section>


        {/* Final CTA */}

        <section className="landing-section landing-container">

          <div className="landing-final-cta">

            <div className="landing-cta-icon">

              <GraduationCap size={36} />

            </div>

            <h2>Experience learning differently.</h2>

            <p>
              Build your knowledge, one concept at a time.
            </p>

            <Link
              className="landing-button landing-button--primary"
              to={startPath}
            >

              {isAuthenticated
                ? 'Go to your workspace'
                : 'Create your free account'}

              <ArrowRight size={18} />

            </Link>

            <span>Learn. Practice. Progress.</span>

          </div>

        </section>

      </main>


      {/* Footer */}

      <footer className="landing-footer">

        <div className="landing-container landing-footer-inner">

          <div>

            <a
  href="#hero"
  className="landing-brand-link"
  aria-label="StackSyllab AI — back to top"
>
  <BrandLogo />
</a>

            <p>
              Built for the next generation of developers.
            </p>

          </div>

          <p className="landing-copyright">
            © {new Date().getFullYear()} StackSyllab AI
          </p>

        </div>

      </footer>

    </div>
  );
}

export default LandingPage;
