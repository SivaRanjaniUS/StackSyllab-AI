import {
  GraduationCap,
  TrendingUp,
  BookOpen,
  Info,
  LoaderCircle,
  SlidersHorizontal,
} from 'lucide-react';

import {
  DIFFICULTY_LABELS,
} from '../../constants/quizOptions';


function AdaptiveDifficulty({
  personalized,
  selectedDifficulty,
  profileLevel,
  recommendation,
  loading,
  error,
  hasTopic,
}) {

  let heading;
  let message;
  let difficulty = '';
  let Icon = GraduationCap;
  let variant = 'default';

  if (selectedDifficulty !== 'automatic') {

    difficulty = selectedDifficulty;

    heading = 'Your preferred difficulty';

    message =
      'Your manually selected difficulty will be used.';

    Icon = SlidersHorizontal;

  } else if (!personalized) {

    difficulty = 'beginner';

    heading = 'Default difficulty';

    message =
      'Automatic difficulty uses the beginner level when personalization is disabled.';

  } else if (!hasTopic) {

    heading = 'Adaptive difficulty';

    message =
      'Choose a subject and topic to see your recommended difficulty.';

    Icon = Info;

  } else if (loading) {

    heading = 'Checking your learning progress';

    message =
      'Retrieving your recommended difficulty.';

    Icon = LoaderCircle;

  } else if (error || !recommendation) {

    heading = 'Recommendation unavailable';

    message =
      'You can still generate a quiz. The backend will determine the difficulty.';

    Icon = Info;

  } else {

    difficulty =
      recommendation.recommended_difficulty;

    const levels = [
      'beginner',
      'intermediate',
      'advanced',
    ];

    const baseIndex = levels.indexOf(
      recommendation.base_difficulty
    );

    const recommendedIndex = levels.indexOf(
      difficulty
    );

    if (
      recommendation.adapted &&
      recommendedIndex > baseIndex
    ) {

      heading = 'Ready for a new challenge';

      message =
        'Your recent quiz performance suggests trying a higher difficulty.';

      Icon = TrendingUp;

      variant = 'challenge';

    } else if (
      recommendation.adapted &&
      recommendedIndex < baseIndex
    ) {

      heading = 'Strengthen your foundations';

      message =
        'A foundational quiz may help reinforce your understanding.';

      Icon = BookOpen;

    } else {

      heading = 'Continue at your current level';

      message =
        'Your current learning level is recommended based on the available practice history.';

    }

  }

  return (

    <section
      className={`quiz-adaptive-card ${variant}`}
      aria-live="polite"
    >

      {personalized &&
        selectedDifficulty === 'automatic' && (

        <div className="quiz-adaptive-levels">

          <div>

            <span>Profile level</span>

            <strong>
              {DIFFICULTY_LABELS[profileLevel]}
            </strong>

          </div>

          <div>

            <span>Recommended difficulty</span>

            <strong className="quiz-adaptive-value">

              {difficulty
                ? DIFFICULTY_LABELS[difficulty]
                : loading
                  ? 'Checking...'
                  : error
                    ? 'Unavailable'
                    : 'Pending'}

            </strong>

          </div>

        </div>

      )}

      <div className="quiz-adaptive-message">

        <Icon
          size={20}
          className={
            loading ? 'quiz-adaptive-spinner' : ''
          }
          aria-hidden="true"
        />

        <div>

          <strong>{heading}</strong>

          <p>{message}</p>

        </div>

      </div>

      {personalized &&
        selectedDifficulty === 'automatic' &&
        difficulty && (

        <small className="quiz-adaptive-note">

          You can change the difficulty in
          Customize your quiz.

        </small>

      )}

    </section>

  );

}

export default AdaptiveDifficulty;