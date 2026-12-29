import { useEffect, useState } from 'react';

import {
  ArrowLeft,
  ArrowRight,
  Clock,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  X,
} from 'lucide-react';

import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';

import {
  DIFFICULTY_LABELS,
  QUESTION_STYLE_OPTIONS,
} from '../../constants/quizOptions';

import './QuizPlayer.css';


function QuizPlayer({ quiz, onExit }) {

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});

  const [startedAt] = useState(() => Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [finishConfirmOpen, setFinishConfirmOpen] = useState(false);

  const [completed, setCompleted] = useState(false);


  // Quiz information

  const questions = quiz.questions;
  const totalQuestions = questions.length;

  const currentQuestion = questions[currentIndex];

  const answeredCount = Object.keys(answers).length;

  const allAnswered = answeredCount === totalQuestions;

  const progress = (answeredCount / totalQuestions) * 100;

  const isFirstQuestion = currentIndex === 0;

  const isLastQuestion = currentIndex === totalQuestions - 1;

  const questionTypeLabel =
    QUESTION_STYLE_OPTIONS.find(
      option => option.value === currentQuestion.question_type
    )?.label || 'Practice question';


  // Elapsed timer

  useEffect(() => {

    if (completed) return;

    const interval = setInterval(() => {

      setElapsedSeconds(
        Math.floor((Date.now() - startedAt) / 1000)
      );

    }, 1000);

    return () => clearInterval(interval);

  }, [startedAt, completed]);


  // Warn before refreshing or closing the browser

  useEffect(() => {

    if (completed) return;

    function handleBeforeUnload(event) {

      event.preventDefault();
      event.returnValue = '';

    }

    window.addEventListener(
      'beforeunload',
      handleBeforeUnload
    );

    return () => {

      window.removeEventListener(
        'beforeunload',
        handleBeforeUnload
      );

    };

  }, [completed]);


  // Format elapsed time

  function formatTime(seconds) {

    const minutes = Math.floor(seconds / 60);

    const remainingSeconds = seconds % 60;

    return (
      `${String(minutes).padStart(2, '0')}:` +
      `${String(remainingSeconds).padStart(2, '0')}`
    );

  }


  // Store selected answer

  function selectAnswer(optionIndex) {

    setAnswers(previous => ({
      ...previous,
      [currentQuestion.id]: optionIndex,
    }));

  }


  // Navigate between questions

  function goToQuestion(index) {

    if (index >= 0 && index < totalQuestions) {

      setCurrentIndex(index);

    }

  }


  // Temporary completion handler
  // Backend submission will be implemented in Session 15

  function finishQuiz() {

    if (!allAnswered) return;

    setElapsedSeconds(
      Math.floor((Date.now() - startedAt) / 1000)
    );

    setFinishConfirmOpen(false);
    setCompleted(true);

  }


  // Temporary completion screen

  if (completed) {

    return (

      <section className="quiz-ready-card">

        <div className="quiz-ready-icon">

          <CheckCircle2 size={38} />

        </div>

        <h2>Practice completed!</h2>

        <p>{quiz.title}</p>

        <div className="quiz-profile-tags">

          <span>
            <ClipboardCheck size={16} />
            {answeredCount} of {totalQuestions} answered
          </span>

          <span>
            <Clock size={16} />
            {formatTime(elapsedSeconds)}
          </span>

        </div>

        <p className="quiz-ready-note">
          All questions have been answered.
          Score calculation and attempt saving
          are not available yet.
        </p>

        <Button onClick={onExit}>
          Back to Quiz Centre
        </Button>

      </section>

    );

  }


  return (

    <div className="quiz-player">

      {/* Assessment header */}

      <section className="quiz-player-header">

        <div className="quiz-player-heading">

          <span className="quiz-player-eyebrow">
            YOUR PRACTICE SESSION
          </span>

          <h1>{quiz.title}</h1>

          <div className="quiz-player-meta">

            <span>{quiz.subject}</span>

            <span>{quiz.topic}</span>

            <span>
              <GraduationCap size={15} />
              {DIFFICULTY_LABELS[quiz.difficulty]}
            </span>

          </div>

        </div>

        <button
          type="button"
          className="quiz-exit-button"
          onClick={() => setExitConfirmOpen(true)}
        >

          <X size={18} />

          Exit quiz

        </button>

      </section>


      {/* Progress and timer */}

      <section className="quiz-player-progress">

        <div className="quiz-progress-heading">

          <div>

            <strong>
              {answeredCount} of {totalQuestions} answered
            </strong>

            <span className="quiz-progress-caption">
              Take your time and think through each question.
            </span>

          </div>

          <div className="quiz-timer">

            <Clock size={18} />

            <span>{formatTime(elapsedSeconds)}</span>

          </div>

        </div>

        <div
          className="quiz-progress-track"
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={totalQuestions}
          aria-valuenow={answeredCount}
        >

          <div
            className="quiz-progress-fill"
            style={{ width: `${progress}%` }}
          />

        </div>

      </section>


      {/* Question navigation */}

      <section className="quiz-question-navigation">

        <div className="quiz-navigation-heading">

          <strong>Questions</strong>

          <div className="quiz-navigation-legend">

            <span>
              <i className="legend-current" />
              Current
            </span>

            <span>
              <i className="legend-answered" />
              Answered
            </span>

          </div>

        </div>

        <div className="quiz-number-grid">

          {questions.map((question, index) => {

            const isCurrent = index === currentIndex;

            const isAnswered =
              answers[question.id] !== undefined;

            return (

              <button
                key={question.id}
                type="button"
                className={[
                  'quiz-number-button',
                  isCurrent ? 'current' : '',
                  isAnswered ? 'answered' : '',
                ].join(' ')}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={
                  `Question ${index + 1}, ` +
                  `${isAnswered ? 'answered' : 'unanswered'}`
                }
                onClick={() => goToQuestion(index)}
              >

                {index + 1}

              </button>

            );

          })}

        </div>

      </section>


      {/* Current question */}

      <section className="quiz-question-card">

        <div className="quiz-question-heading">

          <span className="quiz-question-counter">
            QUESTION {currentIndex + 1} OF {totalQuestions}
          </span>

          <span className="quiz-question-type">
            {questionTypeLabel}
          </span>

        </div>

        <fieldset className="quiz-answer-fieldset">

          <legend className="quiz-question-text">

            {currentQuestion.question}

          </legend>

          <div className="quiz-answer-options">

            {currentQuestion.options.map((option, index) => {

              const selected =
                answers[currentQuestion.id] === index;

              return (

                <label
                  key={`${currentQuestion.id}-${index}`}
                  className={
                    `quiz-answer-option ${
                      selected ? 'selected' : ''
                    }`
                  }
                >

                  <input
                    type="radio"
                    name={`question-${currentQuestion.id}`}
                    value={index}
                    checked={selected}
                    onChange={() => selectAnswer(index)}
                  />

                  <span className="quiz-option-letter">

                    {String.fromCharCode(65 + index)}

                  </span>

                  <span className="quiz-option-text">

                    {option}

                  </span>

                  {selected && (

                    <CheckCircle2
                      size={20}
                      className="quiz-option-check"
                      aria-hidden="true"
                    />

                  )}

                </label>

              );

            })}

          </div>

        </fieldset>


        {/* Previous and next controls */}

        <div className="quiz-player-actions">

          <Button
            variant="secondary"
            disabled={isFirstQuestion}
            onClick={() => goToQuestion(currentIndex - 1)}
          >

            <ArrowLeft size={18} />

            Previous

          </Button>

          {isLastQuestion ? (

            <Button
              disabled={!allAnswered}
              onClick={() => setFinishConfirmOpen(true)}
            >

              Finish practice

              <CheckCircle2 size={18} />

            </Button>

          ) : (

            <Button
              onClick={() => goToQuestion(currentIndex + 1)}
            >

              Next question

              <ArrowRight size={18} />

            </Button>

          )}

        </div>

        {isLastQuestion && !allAnswered && (

          <p className="quiz-unanswered-note">

            Please answer all questions before finishing.

            {' '}

            {totalQuestions - answeredCount} remaining.

          </p>

        )}

      </section>


      {/* Exit confirmation */}

      <ConfirmModal
        open={exitConfirmOpen}
        title="Leave this quiz?"
        message="Your current answers will be lost. The generated quiz itself remains saved."
        confirmText="Leave quiz"
        onCancel={() => setExitConfirmOpen(false)}
        onConfirm={onExit}
      />


      {/* Completion confirmation */}

      <ConfirmModal
        open={finishConfirmOpen}
        title="Finish your practice?"
        message="You have answered every question. Are you ready to finish?"
        confirmText="Finish practice"
        onCancel={() => setFinishConfirmOpen(false)}
        onConfirm={finishQuiz}
      />

    </div>

  );

}

export default QuizPlayer;