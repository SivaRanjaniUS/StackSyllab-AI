import { useEffect, useRef, useState } from 'react';

import {
  ArrowLeft,
  ArrowRight,
  Clock,
  CheckCircle2,
  GraduationCap,
  X,
  AlertCircle,
} from 'lucide-react';

import { useAuth } from '../../context/useAuth';
import { useToast } from '../../context/useToast';

import Button from '../ui/Button';
import ConfirmModal from '../ui/ConfirmModal';

import QuizResult from './QuizResult';

import {
  DIFFICULTY_LABELS,
  QUESTION_STYLE_OPTIONS,
} from '../../constants/quizOptions';

import {
  submitQuizAttempt,
} from '../../services/quizService';

import './QuizPlayer.css';


function formatTime(seconds) {

  const minutes = Math.floor(seconds / 60);

  const remainingSeconds = seconds % 60;

  return (
    `${String(minutes).padStart(2, '0')}:` +
    `${String(remainingSeconds).padStart(2, '0')}`
  );

}


function QuizPlayer({
  quiz,
  onExit,
  exitLabel = 'Back to Quiz Centre',
}) {

  const [attemptNumber, setAttemptNumber] = useState(0);

  return (

    <QuizAttemptPlayer
      key={`${quiz.id}-${attemptNumber}`}
      quiz={quiz}
      onExit={onExit}
      exitLabel={exitLabel}
      onRetry={() =>
        setAttemptNumber(previous => previous + 1)
      }
    />

  );

}


function QuizAttemptPlayer({
  quiz,
  onExit,
  onRetry,
  exitLabel,
}) {

  const { token, logout } = useAuth();

  const { showToast } = useToast();

  const [currentIndex, setCurrentIndex] = useState(0);

  const [answers, setAnswers] = useState({});

  const [startedAt] = useState(() => Date.now());

  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [submissionId] = useState(
    () => crypto.randomUUID()
  );

  const [exitConfirmOpen, setExitConfirmOpen] =
    useState(false);

  const [finishConfirmOpen, setFinishConfirmOpen] =
    useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [submissionError, setSubmissionError] =
    useState('');

  const [submissionPayload, setSubmissionPayload] =
    useState(null);

  const [result, setResult] = useState(null);

  const requestInProgress = useRef(false);

  const playerRef = useRef(null);


  // Quiz information

  const questions = quiz.questions;

  const totalQuestions = questions.length;

  const currentQuestion = questions[currentIndex];

  const answeredCount = Object.keys(answers).length;

  const allAnswered = answeredCount === totalQuestions;

  const progress =
    (answeredCount / totalQuestions) * 100;

  const isFirstQuestion = currentIndex === 0;

  const isLastQuestion =
    currentIndex === totalQuestions - 1;

  const answersLocked = submissionPayload !== null;

  const questionTypeLabel =
    QUESTION_STYLE_OPTIONS.find(
      option =>
        option.value === currentQuestion.question_type
    )?.label || 'Practice question';


  // Elapsed timer

  useEffect(() => {

    if (result || answersLocked) return;

    const interval = window.setInterval(() => {

      setElapsedSeconds(
        Math.max(
          0,
          Math.floor((Date.now() - startedAt) / 1000)
        )
      );

    }, 1000);

    return () => window.clearInterval(interval);

  }, [startedAt, result, answersLocked]);


  // Warn before refreshing or closing the browser

  useEffect(() => {

    if (result) return;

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

  }, [result]);


  // Scroll to the beginning of the practice or result

  useEffect(() => {

    playerRef.current?.scrollIntoView({
      behavior: 'instant',
      block: 'start',
    });

  }, [result]);


  // Store selected answer

  function selectAnswer(optionIndex) {

    if (answersLocked || submitting) return;

    setAnswers(previous => ({
      ...previous,
      [currentQuestion.id]: optionIndex,
    }));

  }


  // Navigate between questions

  function goToQuestion(index) {

    if (
      index >= 0 &&
      index < totalQuestions &&
      !submitting
    ) {

      setCurrentIndex(index);

    }

  }


  // Submit quiz for server-side evaluation

  async function finishQuiz() {

    if (!allAnswered || requestInProgress.current) {
      return;
    }

    const payload = submissionPayload || {

      submission_id: submissionId,

      answers: questions.map(question => ({
        question_id: question.id,
        selected_option_index: answers[question.id],
      })),

      duration_seconds: Math.max(
        0,
        Math.floor((Date.now() - startedAt) / 1000)
      ),

    };

    requestInProgress.current = true;

    setSubmissionPayload(payload);

    setElapsedSeconds(payload.duration_seconds);

    setFinishConfirmOpen(false);

    setSubmitting(true);

    setSubmissionError('');

    try {

      const response = await submitQuizAttempt(
        quiz.id,
        payload,
        token
      );

      setResult(response);

      showToast(
        'Your practice attempt has been saved!',
        'success'
      );

    } catch (error) {

      if (error.status === 401 || error.status === 403) {

        logout();

        return;

      }

      setSubmissionError(
        error.message ||
        'Unable to retrieve your result. Please try again.'
      );

    } finally {

      requestInProgress.current = false;

      setSubmitting(false);

    }

  }


  // Display evaluated result

  if (result) {

    return (

      <div
        className="quiz-result-wrapper"
        ref={playerRef}
      >

        <QuizResult
  result={result}
  onRetry={onRetry}
  onExit={onExit}
  exitLabel={exitLabel}
/>

      </div>

    );

  }


  return (

    <div
      className="quiz-player"
      ref={playerRef}
    >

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
          disabled={submitting}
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
                disabled={submitting}
                className={[
                  'quiz-number-button',
                  isCurrent ? 'current' : '',
                  isAnswered ? 'answered' : '',
                ].join(' ')}
                aria-current={
                  isCurrent ? 'step' : undefined
                }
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

        <fieldset
          className="quiz-answer-fieldset"
          disabled={answersLocked || submitting}
        >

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


        {/* Submission error */}

        {submissionError && (

          <div
            className="quiz-submission-error"
            role="alert"
          >

            <AlertCircle size={22} />

            <div>

              <strong>
                We couldn't retrieve your quiz result.
              </strong>

              <p>{submissionError}</p>

              <p>
                Your submitted answers are preserved.
                Try submitting again without changing them.
              </p>

            </div>

          </div>

        )}


        {/* Submission status */}

        {submitting && (

          <div
            className="quiz-submission-status"
            role="status"
          >

            Evaluating and saving your practice attempt...

          </div>

        )}


        {/* Previous and next controls */}

        <div className="quiz-player-actions">

          <Button
            variant="secondary"
            disabled={isFirstQuestion || submitting}
            onClick={() =>
              goToQuestion(currentIndex - 1)
            }
          >

            <ArrowLeft size={18} />

            Previous

          </Button>

          {answersLocked ? (

            <Button
              loading={submitting}
              disabled={submitting}
              onClick={finishQuiz}
            >

              Retry submission

            </Button>

          ) : isLastQuestion ? (

            <Button
              disabled={!allAnswered || submitting}
              onClick={() => setFinishConfirmOpen(true)}
            >

              Finish practice

              <CheckCircle2 size={18} />

            </Button>

          ) : (

            <Button
              disabled={submitting}
              onClick={() =>
                goToQuestion(currentIndex + 1)
              }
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
        message={
          answersLocked
            ? 'Your result may already have been saved. Leaving will end this practice session.'
            : 'Your current answers will be lost. The generated quiz itself remains saved.'
        }
        confirmText="Leave quiz"
        onCancel={() => setExitConfirmOpen(false)}
        onConfirm={onExit}
      />


      {/* Completion confirmation */}

      <ConfirmModal
        open={finishConfirmOpen}
        title="Finish your practice?"
        message="You have answered all questions. Submit your answers to view your score and explanations."
        confirmText="Finish practice"
        onCancel={() => setFinishConfirmOpen(false)}
        onConfirm={finishQuiz}
      />

    </div>

  );

}

export default QuizPlayer;