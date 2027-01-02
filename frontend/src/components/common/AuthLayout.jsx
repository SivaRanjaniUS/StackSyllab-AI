
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

import BrandLogo from './BrandLogo';
import ThemeToggle from './ThemeToggle';

import './AuthLayout.css';


function AuthLayout({
  children,
  showGuestLink = false,
}) {

  return (

    <main className="auth-layout">

      <section className="auth-brand-panel">

        <BrandLogo />

        <div className="auth-brand-content">

          <svg
            className="auth-illustration"
            viewBox="0 0 240 220"
            aria-hidden="true"
          >

            <circle
              cx="120" cy="110" r="96"
              className="auth-orbit"
              strokeDasharray="3 7"
            />

            <circle
              cx="120" cy="110" r="76"
              className="auth-orbit"
            />

            <g className="auth-layers">
              <path d="M48 132 L120 94 L192 132 L120 170 Z" />
              <path d="M48 108 L120 70 L192 108 L120 146 Z" />
              <path d="M48 84 L120 46 L192 84 L120 122 Z" />
            </g>

            <path
              className="auth-sparkle"
              d="M185 20 Q185 40 205 40
                 Q185 40 185 60
                 Q185 40 165 40
                 Q185 40 185 20"
            />

          </svg>

          <span className="auth-eyebrow">
            LEARN. PRACTICE. PROGRESS.
          </span>

          <h1>
            Your learning.<br />Your pace.
          </h1>

          <p>
            A smarter way to learn, practice
            and grow as a developer.
          </p>

          <ul className="auth-benefits">
            <li>Personalized AI lessons</li>
            <li>Practice with adaptive quizzes</li>
            <li>Learn from your own materials</li>
          </ul>

        </div>

        <small>
          Built for the next generation of developers.
        </small>

      </section>


      <section className="auth-form-panel">

        <div className="auth-topbar">

          <div className="auth-mobile-logo">
            <BrandLogo />
          </div>

          <div className="auth-topbar-actions">

            {showGuestLink && (

              <Link
                to="/welcome"
                className="auth-guest-link"
              >

                <Compass
                  size={18}
                  aria-hidden="true"
                />

                <span>Explore as guest</span>

              </Link>

            )}

            <ThemeToggle />

          </div>

        </div>


        <div className="auth-form-container">
          {children}
        </div>


        <footer className="auth-footer">
          © {new Date().getFullYear()} StackSyllab AI
        </footer>

      </section>

    </main>

  );
}

export default AuthLayout;
