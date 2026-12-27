export const SKILL_LEVELS = [
  {
    value: 'beginner',
    label: 'Beginner',
    description: 'Build a strong foundation',
  },
  {
    value: 'intermediate',
    label: 'Intermediate',
    description: 'Strengthen existing knowledge',
  },
  {
    value: 'advanced',
    label: 'Advanced',
    description: 'Explore deeper concepts',
  },
];

export const TEACHING_PREFERENCES = [
  { value: 'code_first', label: 'Code-first' },
  { value: 'theory_first', label: 'Theory-first' },
  { value: 'storytelling', label: 'Storytelling' },
  { value: 'real_world_examples', label: 'Real-world examples' },
  { value: 'step_by_step', label: 'Step-by-step' },
  { value: 'interactive_questions', label: 'Interactive questions' },
];

export const CONTENT_DEPTHS = [
  { value: 'concise', label: 'Concise' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'detailed', label: 'Detailed' },
];

export const LEARNING_GOALS = [
  { value: 'learn_from_scratch', label: 'Learn from scratch' },
  { value: 'strengthen_fundamentals', label: 'Strengthen fundamentals' },
  { value: 'interview_preparation', label: 'Interview preparation' },
  { value: 'build_projects', label: 'Build projects' },
  { value: 'revision', label: 'Revision' },
];

export const SESSION_DURATIONS = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
  { value: 60, label: '60 min' },
];

export const DEFAULT_PROFILE = {
  skill_level: 'beginner',
  teaching_preferences: [
    'step_by_step',
    'real_world_examples',
  ],
  content_depth: 'balanced',
  learning_goal: 'strengthen_fundamentals',
  session_duration: 30,
  personalization_enabled: true,
};