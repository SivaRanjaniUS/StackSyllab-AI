const DIFFICULTY_LEVELS = [
  'beginner',
  'intermediate',
  'advanced',
];


const VALID_RECOMMENDATIONS = [
  'revisit',
  'reinforce',
  'challenge',
];


// Validate recommendation type.

function normalizeRecommendation(value) {

  return VALID_RECOMMENDATIONS.includes(value)
    ? value
    : '';

}


// Calculate the suggested learning level.

export function getRecommendedLevel(
  profileLevel,
  recommendation
) {

  const currentIndex =
    DIFFICULTY_LEVELS.indexOf(profileLevel);

  const baseIndex =
    currentIndex >= 0 ? currentIndex : 0;

  let adjustment = 0;

  if (recommendation === 'challenge') {

    adjustment = 1;

  } else if (recommendation === 'revisit') {

    adjustment = -1;

  }

  const recommendedIndex = Math.max(
    0,
    Math.min(
      DIFFICULTY_LEVELS.length - 1,
      baseIndex + adjustment
    )
  );

  return DIFFICULTY_LEVELS[recommendedIndex];

}


// Open an existing saved lesson.

export function getSavedLessonPath(lessonId) {

  const params = new URLSearchParams({
    lessonId: String(lessonId),
  });

  return `/learning-studio?${params.toString()}`;

}


// Build reusable topic navigation parameters.

function buildTopicParams(
  subject,
  topic,
  recommendation
) {

  const params = new URLSearchParams({
    subject,
    topic,
  });

  const validRecommendation =
    normalizeRecommendation(recommendation);

  if (validRecommendation) {

    params.set(
      'recommendation',
      validRecommendation
    );

  }

  return params;

}


// Open Learning Studio with a prefilled topic.

export function getLearningTopicPath(
  subject,
  topic,
  recommendation = ''
) {

  const params = buildTopicParams(
    subject,
    topic,
    recommendation
  );

  return `/learning-studio?${params.toString()}`;

}


// Open Quiz Centre with a prefilled topic.

export function getQuizTopicPath(
  subject,
  topic,
  recommendation = ''
) {

  const params = buildTopicParams(
    subject,
    topic,
    recommendation
  );

  return `/quiz-centre?${params.toString()}`;

}


// Read incoming navigation parameters.

export function readLearningNavigation(search) {

  const params = new URLSearchParams(search);

  const rawLessonId = params.get('lessonId') || '';

  const parsedLessonId = Number(rawLessonId);

  const lessonId =
    /^\d+$/.test(rawLessonId) &&
    Number.isSafeInteger(parsedLessonId) &&
    parsedLessonId > 0
      ? parsedLessonId
      : null;

  return {

    lessonId,

    subject: (params.get('subject') || '')
      .trim()
      .slice(0, 100),

    topic: (params.get('topic') || '')
      .trim()
      .slice(0, 200),

    recommendation: normalizeRecommendation(
      params.get('recommendation')
    ),

  };

}