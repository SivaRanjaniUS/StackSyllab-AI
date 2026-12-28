import {
  FileText,
  Lightbulb,
  Code2,
  Zap,
  BookOpen,
  BriefcaseBusiness,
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


export const DEFAULT_LEARNING_REQUEST = {

  subject: '',

  topic: '',

  content_type: 'explanation',

  skill_level: null,

  personalize: true,

  custom_instructions: '',

};