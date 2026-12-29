import {
  FileText,
  Lightbulb,
  Code2,
  Zap,
  BookOpen,
  BriefcaseBusiness,
  Sparkles,
  Brain,
  Library,
} from 'lucide-react';


export const CONTENT_TYPE_UI = {

  notes: {
    icon: FileText,
    description: 'Organized essentials',
  },

  explanation: {
    icon: Lightbulb,
    description: 'Understand the why',
  },

  code_examples: {
    icon: Code2,
    description: 'Learn by doing',
  },

  quick_revision: {
    icon: Zap,
    description: 'Refresh your knowledge',
  },

  deep_dive: {
    icon: BookOpen,
    description: 'Explore in depth',
  },

  interview_prep: {
    icon: BriefcaseBusiness,
    description: 'Prepare with confidence',
  },

};

export const KNOWLEDGE_SOURCE_OPTIONS = [

  {
    value: 'automatic',
    label: 'Automatic',
    description:
      'Combine relevant study materials with general AI knowledge.',
    icon: Sparkles,
    recommended: true,
  },

  {
    value: 'ai_only',
    label: 'AI knowledge only',
    description:
      'Generate lessons without accessing uploaded documents.',
    icon: Brain,
  },

  {
    value: 'documents_only',
    label: 'Focus on my study materials',
    description:
      'Prioritize your uploaded materials and limit unsupported information. Relevant documents are required.',
    icon: Library,
  },

];

export const DEFAULT_LEARNING_REQUEST = {

  subject: '',

  topic: '',

  content_type: 'explanation',

  skill_level: null,

  personalize: true,

  knowledge_source: 'automatic',

  custom_instructions: '',

};