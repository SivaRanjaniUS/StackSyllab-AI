
import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Sparkles,
  LockKeyhole,
} from 'lucide-react';

import BrandLogo from '../components/common/BrandLogo';
import ThemeToggle from '../components/common/ThemeToggle';
import Button from '../components/ui/Button';

import { useAuth } from '../context/useAuth';

import {
  SAMPLE_LESSON,
  SAMPLE_QUIZ,
} from '../data/guestContent';

import './LandingPage.css';
import './GuestExperience.css';


function GuestExperience() {

  const { isAuthenticated } = useAuth();

  const [view, setView] = useState('lesson');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});

  const lesson = SAMPLE_LESSON;
  const questions = SAMPLE_QUIZ;

  const question = questions[currentIndex];

  const answeredCount = Object.keys(answers).length;

  const correctCount = questions.filter(
    item => answers[item.id] === item.correctIndex
  ).length;

  const score = Math.round(
    (correctCount / questions.length) * 100
  );

  const startPath = isAuthenticated
    ? '/dashboard'
    : '/register';


  function changeView(nextView) {

    setView(nextView);

    window.scrollTo({
      top: 0,
      behavior: 'instant',
    });

  }


  function startQuiz() {

    setAnswers({});
    setCurrentIndex(0);

    changeView('quiz');

  }


  function selectAnswer(optionIndex) {

    setAnswers(previous => ({
      ...previous,
      [question.id]: optionIndex,
    }));

  }


  function nextQuestion() {

    if (answers[question.id] === undefined) {
      return;
    }

    if (currentIndex < questions.length - 1) {

      setCurrentIndex(previous => previous + 1);

    } else if (answeredCount === questions.length) {

      changeView('result');

    }

  }


  return (

    <div className="landing-page guest-page">

      <header className="landing-header">

        <nav
          className="landing-nav landing-container"
          aria-label="Guest navigation"
        >

          <Link
            to="/welcome"
            className="landing-brand-link"
            aria-label="StackSyllab AI welcome page"
          >
            <BrandLogo compact />
          </Link>

          <div className="landing-nav-actions">

            <ThemeToggle compact />

            {!isAuthenticated && (

              <Link
                to="/login"
                className="landing-sign-in"
              >
                Sign in
              </Link>

            )}

            <Link
              to={startPath}
              className="landing-button landing-button--primary landing-nav-cta"
            >
              {isAuthenticated
                ? 'Dashboard'
                : 'Get started'}
            </Link>

          </div>

        </nav>

      </header>


      <main className="guest-container">

        <Link
          to="/welcome"
          className="guest-back-link"
        >
          <ArrowLeft size={17} />
          Back to welcome
        </Link>


        <div className="guest-intro">

          <span className="guest-eyebrow">
            <Sparkles size={16} />
            GUEST EXPERIENCE
          </span>

          <h1>Experience StackSyllab AI</h1>

          <p>
            Explore a sample lesson and test your
            understanding before creating an account.
          </p>

        </div>


        <div className="guest-demo-notice">

          <BookOpen size={20} />

          <div>

            <strong>You're exploring a demo.</strong>

            <p>
              This is predefined sample content.
              No AI generation or progress saving
              takes place in guest mode.
            </p>

          </div>

        </div>


        <div
          className="guest-tabs"
          aria-label="Guest learning activities"
        >

          <button
            type="button"
            className={`guest-tab ${
              view === 'lesson' ? 'guest-tab--active' : ''
            }`}
            aria-pressed={view === 'lesson'}
            onClick={() => changeView('lesson')}
          >
            <BookOpen size={18} />
            Sample lesson
          </button>

          <button
            type="button"
            className={`guest-tab ${
              view !== 'lesson' ? 'guest-tab--active' : ''
            }`}
            aria-pressed={view !== 'lesson'}
            onClick={() => changeView(
              answeredCount === questions.length
                ? 'result'
                : 'quiz'
            )}
          >
            <Brain size={18} />
            Sample quiz
          </button>

        </div>


        {/* Sample lesson */}

        {view === 'lesson' && (

          <article className="guest-panel">

            <div className="guest-meta">

              <span>{lesson.subject}</span>
              <span>{lesson.skillLevel}</span>

              <span>
                <Clock size={14} />
                {lesson.duration}
              </span>

            </div>

            <h2>{lesson.title}</h2>

            <p>{lesson.introduction}</p>


            <section className="guest-lesson-section">

              <h3>Learning objectives</h3>

              <ul className="guest-list">

                {lesson.objectives.map(item => (

                  <li key={item}>
                    <CheckCircle2 size={17} />
                    <span>{item}</span>
                  </li>

                ))}

              </ul>

            </section>


            {lesson.sections.map(section => (

              <section
                className="guest-lesson-section"
                key={section.title}
              >

                <h3>{section.title}</h3>

                <p>{section.description}</p>

                <div className="guest-code-block">

                  <div className="guest-code-header">
                    Python
                  </div>

                  <pre>
                    <code>{section.code}</code>
                  </pre>

                </div>

                <div className="guest-output">

                  <span>Expected output</span>

                  <pre>{section.output}</pre>

                </div>

                <p>{section.explanation}</p>

              </section>

            ))}


            <section className="guest-lesson-section">

              <h3>Common mistakes</h3>

              <ul className="guest-bullet-list">

                {lesson.commonMistakes.map(item => (
                  <li key={item}>{item}</li>
                ))}

              </ul>

            </section>


            <section className="guest-lesson-section">

              <h3>Key takeaways</h3>

              <ul className="guest-list">

                {lesson.takeaways.map(item => (

                  <li key={item}>
                    <CheckCircle2 size={17} />
                    <span>{item}</span>
                  </li>

                ))}

              </ul>

            </section>


            <div className="guest-practice-cta">

              <div>

                <h3>Ready to test your knowledge?</h3>

                <p>
                  Try five questions based on this lesson.
                </p>

              </div>

              <Button onClick={startQuiz}>
                Take sample quiz
                <ArrowRight size={17} />
              </Button>

            </div>

          </article>

        )}


        {/* Interactive quiz */}

        {view === 'quiz' && (

          <section className="guest-panel">

            <div className="guest-meta">
              <span>Python</span>
              <span>Beginner</span>
              <span>5 questions</span>
            </div>

            <h2>Python Lists — Practice Quiz</h2>

            <div className="guest-progress-label">

              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>

              <span>
                {answeredCount} answered
              </span>

            </div>

            <div
              className="guest-progress-track"
              role="progressbar"
              aria-label="Questions answered"
              aria-valuemin={0}
              aria-valuemax={questions.length}
              aria-valuenow={answeredCount}
            >

              <div
                className="guest-progress-fill"
                style={{
                  width: `${
                    answeredCount / questions.length * 100
                  }%`,
                }}
              />

            </div>


            <fieldset
              className="guest-question"
              key={question.id}
            >

              <legend>{question.question}</legend>

              <div className="guest-options">

                {question.options.map((option, index) => (

                  <label
                    key={index}
                    className={`guest-option ${
                      answers[question.id] === index
                        ? 'guest-option--selected'
                        : ''
                    }`}
                  >

                    <input
                      type="radio"
                      name={`question-${question.id}`}
                      checked={
                        answers[question.id] === index
                      }
                      onChange={() => selectAnswer(index)}
                    />

                    <span>{option}</span>

                  </label>

                ))}

              </div>

            </fieldset>


            <div className="guest-quiz-navigation">

              <Button
                variant="secondary"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex(
                  previous => previous - 1
                )}
              >
                <ArrowLeft size={16} />
                Previous
              </Button>

              <Button
                disabled={
                  answers[question.id] === undefined
                }
                onClick={nextQuestion}
              >
                {currentIndex === questions.length - 1
                  ? 'Submit quiz'
                  : 'Next question'}

                <ArrowRight size={16} />
              </Button>

            </div>

          </section>

        )}


        {/* Quiz result */}

        {view === 'result' && (

          <section className="guest-panel">

            <div className="guest-result-summary">

              <div
                className="guest-score-ring"
                style={{
                  '--guest-score': `${score}%`,
                }}
              >

                <div className="guest-score-inner">
                  <strong>{score}%</strong>
                  <span>Quiz score</span>
                </div>

              </div>

              <h2>

                {score >= 80
                  ? 'Great work!'
                  : score >= 60
                    ? 'Good progress!'
                    : 'Keep practising!'}

              </h2>

              <p>
                You answered {correctCount} out of{' '}
                {questions.length} questions correctly.
              </p>

            </div>


            <div className="guest-result-stats">

              <div>
                <CheckCircle2 size={22} />
                <strong>{correctCount}</strong>
                <span>Correct</span>
              </div>

              <div>
                <XCircle size={22} />
                <strong>
                  {questions.length - correctCount}
                </strong>
                <span>Incorrect</span>
              </div>

            </div>


            <h3 className="guest-review-title">
              Review your answers
            </h3>


            {questions.map((item, index) => {

              const isCorrect =
                answers[item.id] === item.correctIndex;

              return (

                <article
                  className="guest-review-card"
                  key={item.id}
                >

                  <div className="guest-review-heading">

                    {isCorrect
                      ? <CheckCircle2
                          className="guest-correct"
                          size={20}
                        />
                      : <XCircle
                          className="guest-incorrect"
                          size={20}
                        />}

                    <h4>
                      {index + 1}. {item.question}
                    </h4>

                  </div>

                  <p>
                    Your answer:{' '}
                    <strong>
                      {item.options[answers[item.id]]}
                    </strong>
                  </p>

                  <p className="guest-correct">
                    Correct answer:{' '}
                    {item.options[item.correctIndex]}
                  </p>

                  <div className="guest-explanation">
                    {item.explanation}
                  </div>

                </article>

              );

            })}


            <div className="guest-quiz-navigation">

              <Button
                variant="secondary"
                onClick={() => changeView('lesson')}
              >
                <BookOpen size={17} />
                Review lesson
              </Button>

              <Button onClick={startQuiz}>
                <RotateCcw size={17} />
                Retry quiz
              </Button>

            </div>

          </section>

        )}


        {/* Registration invitation */}

        <section className="guest-unlock">

          <div className="guest-unlock-icon">
            <LockKeyhole size={26} />
          </div>

          <h2>Make your learning personal.</h2>

          <p>
            Unlock personalized AI lessons, adaptive
            quizzes, document-based learning and
            saved learning progress with your own account.
          </p>

          <Link
            to={startPath}
            className="landing-button landing-button--primary"
          >
            {isAuthenticated
              ? 'Continue learning'
              : 'Create your free account'}

            <ArrowRight size={18} />

          </Link>

          {!isAuthenticated && (

            <p className="guest-sign-in-note">
              Already have an account?{' '}
              <Link to="/login">Sign in</Link>
            </p>

          )}

        </section>

      </main>


      <footer className="guest-footer">
        © {new Date().getFullYear()} StackSyllab AI
      </footer>

    </div>

  );

}

export default GuestExperience;
