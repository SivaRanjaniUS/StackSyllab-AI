import { useState } from 'react';

import {
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  ArrowLeft,
  ChevronDown,
  AlertCircle,
  Trophy,
  Target,
  BookOpen,
} from 'lucide-react';

import Button from '../ui/Button';

import './QuizResult.css';


function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds
  ).padStart(2, '0')}`;
}


function getFeedback(score) {
  if (score >= 80) {
    return {
      title: 'Great work!',
      message:
        'You performed well in this practice session. Keep challenging yourself and building your understanding.',
    };
  }

  if (score >= 50) {
    return {
      title: 'You are making progress!',
      message:
        'Review the questions you missed and strengthen your understanding through another practice session.',
    };
  }

  return {
    title: 'Every attempt is a step forward.',
    message:
      'Take some time to revisit the fundamentals. Use the explanations below to guide your next learning session.',
  };
}


function ScoreRing({ score }) {
  const radius = 73;
  const circumference = 2 * Math.PI * radius;

  const offset =
    circumference - (score / 100) * circumference;

  return (
    <div
      className="quiz-score-ring"
      role="img"
      aria-label={`Quiz score: ${score} percent`}
    >
      <svg
        viewBox="0 0 180 180"
        aria-hidden="true"
      >
        <circle
          className="quiz-score-track"
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          strokeWidth="11"
        />

        <circle
          className="quiz-score-value"
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 90 90)"
        />
      </svg>

      <div className="quiz-score-content">
        <strong>{score}%</strong>
        <span>Your score</span>
      </div>
    </div>
  );
}


function AnswerReview({ question, index }) {
  return (
    <details
      className={`quiz-review-item ${
        question.is_correct
          ? 'quiz-review-correct'
          : 'quiz-review-incorrect'
      }`}
    >
      <summary className="quiz-review-summary">

        {question.is_correct ? (
          <CheckCircle2
            size={23}
            className="quiz-review-status-icon"
          />
        ) : (
          <XCircle
            size={23}
            className="quiz-review-status-icon"
          />
        )}

        <div className="quiz-review-question">
          <span>Question {index + 1}</span>
          <strong>{question.question}</strong>
        </div>

        <span className="quiz-review-status">
          {question.is_correct ? 'Correct' : 'Incorrect'}
        </span>

        <ChevronDown
          size={19}
          className="quiz-review-chevron"
        />

      </summary>

      <div className="quiz-review-details">

        <div
          className={`quiz-review-answer ${
            question.is_correct
              ? 'review-answer-correct'
              : 'review-answer-incorrect'
          }`}
        >
          <span>Your answer</span>

          <strong>
            {String.fromCharCode(
              65 + question.selected_option_index
            )}
            .{' '}
            {question.options[
              question.selected_option_index
            ]}
          </strong>
        </div>

        {!question.is_correct && (
          <div className="quiz-review-answer review-answer-correct">
            <span>Correct answer</span>

            <strong>
              {String.fromCharCode(
                65 + question.correct_option_index
              )}
              .{' '}
              {question.options[
                question.correct_option_index
              ]}
            </strong>
          </div>
        )}

        <div className="quiz-review-explanation">
          <h4>
            <BookOpen size={17} />
            Explanation
          </h4>

          <p>{question.explanation}</p>
        </div>

        <div className="quiz-review-concept">
          <Target size={15} />
          <span>Concept: {question.concept}</span>
        </div>

      </div>
    </details>
  );
}


function QuizResult({
  result,
  onRetry,
  onExit,
  exitLabel = 'Back to Quiz Centre',
}) {
  const [filter, setFilter] = useState('all');

  const feedback = getFeedback(result.score_percentage);

  const filteredResults = result.results
    .map((question, index) => ({
      question,
      index,
    }))
    .filter(({ question }) => {
      if (filter === 'correct') {
        return question.is_correct;
      }

      if (filter === 'incorrect') {
        return !question.is_correct;
      }

      return true;
    });

  return (
    <div className="quiz-result">

      <section className="quiz-result-hero">

        <span className="quiz-result-eyebrow">
          <Trophy size={17} />
          PRACTICE COMPLETED
        </span>

        <ScoreRing score={result.score_percentage} />

        <h1>{feedback.title}</h1>

        <h2>{result.title}</h2>

        <p className="quiz-result-feedback">
          {feedback.message}
        </p>

        <div className="quiz-result-saved">
          <CheckCircle2 size={17} />
          Your practice attempt has been saved
        </div>

      </section>

      <section
        className="quiz-result-stats"
        aria-label="Quiz performance summary"
      >

        <div className="quiz-result-stat stat-correct">
          <CheckCircle2 size={23} />

          <strong>
            {result.correct_count}/{result.total_questions}
          </strong>

          <span>Correct</span>
        </div>

        <div className="quiz-result-stat stat-incorrect">
          <XCircle size={23} />

          <strong>{result.incorrect_count}</strong>

          <span>Incorrect</span>
        </div>

        <div className="quiz-result-stat stat-duration">
          <Clock size={23} />

          <strong>
            {formatTime(result.duration_seconds)}
          </strong>

          <span>Time taken</span>
        </div>

      </section>

      <section className="quiz-answer-review">

        <div className="quiz-review-heading">
          <h2>Answer review</h2>

          <p>
            Understand your answers and strengthen your
            knowledge, one concept at a time.
          </p>
        </div>

        <div
          className="quiz-review-filters"
          role="group"
          aria-label="Filter answer review"
        >
          {[
            {
              value: 'all',
              label: `All (${result.total_questions})`,
            },
            {
              value: 'incorrect',
              label: `Incorrect (${result.incorrect_count})`,
            },
            {
              value: 'correct',
              label: `Correct (${result.correct_count})`,
            },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              className={`quiz-review-filter ${
                filter === option.value
                  ? 'quiz-review-filter-active'
                  : ''
              }`}
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="quiz-review-list">

          {filteredResults.length > 0 ? (
            filteredResults.map(({ question, index }) => (
              <AnswerReview
                key={question.question_id}
                question={question}
                index={index}
              />
            ))
          ) : (
            <div className="quiz-review-empty">
              <CheckCircle2 size={30} />

              <p>
                {filter === 'incorrect'
                  ? 'No incorrect answers to review.'
                  : 'No correct answers in this attempt. Keep practising!'}
              </p>
            </div>
          )}

        </div>

      </section>

      <div className="quiz-result-actions">

        <Button
          variant="secondary"
          onClick={onExit}
        >
          <ArrowLeft size={18} />
          {exitLabel}
        </Button>

        <Button onClick={onRetry}>
          <RefreshCw size={18} />
          Retry this quiz
        </Button>

      </div>

      <p className="quiz-result-retry-note">
        Retrying uses the same questions and saves a new
        practice attempt.
      </p>

      <div className="quiz-result-disclaimer">
        <AlertCircle size={17} />

        <span>
          Scores are based on AI-generated answer keys.
          Questions and explanations may contain inaccuracies.
        </span>
      </div>

    </div>
  );
}

export default QuizResult;