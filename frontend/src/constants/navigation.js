import {
  LayoutDashboard,
  Sparkles,
  ClipboardCheck,
  Library,
  BookOpen,
  Settings,
} from 'lucide-react';

export const NAV_ITEMS = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Learning Studio',
    path: '/learning-studio',
    icon: Sparkles,
  },
  {
    label: 'Quiz Centre',
    path: '/quiz-centre',
    icon: ClipboardCheck,
  },
  {
    label: 'Knowledge Library',
    path: '/knowledge-library',
    icon: Library,
  },
  {
    label: 'My Learning',
    path: '/my-learning',
    icon: BookOpen,
  },
];

export const SETTINGS_ITEM = {
  label: 'Settings',
  path: '/settings',
  icon: Settings,
};