export const DEFAULT_QUIZ_REQUEST = {
  subject: '',
  topic: '',
  lesson_id: null,
  difficulty: 'automatic',
  question_count: 5,
  question_style: 'smart_mix',
  personalize: true,
};

export const QUIZ_DIFFICULTY_OPTIONS = [
  {
    value: 'automatic',
    label: 'Automatic',
    description: 'Let us choose the right level for you.',
  },
  {
    value: 'beginner',
    label: 'Beginner',
    description: 'Build confidence with the fundamentals.',
  },
  {
    value: 'intermediate',
    label: 'Intermediate',
    description: 'Strengthen your understanding.',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    description: 'Challenge yourself with deeper concepts.',
  },
];

export const QUESTION_COUNT_OPTIONS = [5, 10, 15];

export const QUESTION_STYLE_OPTIONS = [
  {
    value: 'smart_mix',
    label: 'Smart mix',
    description: 'A balanced variety of question types.',
  },
  {
    value: 'conceptual',
    label: 'Conceptual',
    description: 'Test your understanding of key concepts.',
  },
  {
    value: 'output_prediction',
    label: 'Output prediction',
    description: 'Predict the result of a code snippet.',
  },
  {
    value: 'error_identification',
    label: 'Error identification',
    description: 'Identify errors and understand their causes.',
  },
  {
    value: 'scenario_based',
    label: 'Scenario-based',
    description: 'Apply your knowledge to practical situations.',
  },
];

export const QUESTION_TYPE_LABELS = {
  conceptual: 'Conceptual',
  output_prediction: 'Output prediction',
  error_identification: 'Error identification',
  scenario_based: 'Scenario-based',
};

export const DIFFICULTY_LABELS = {
  automatic: 'Automatic',
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};