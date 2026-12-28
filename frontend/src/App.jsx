import {
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import {
  Sparkles,
  ClipboardCheck,
  Library,
  BookOpen,
  Settings,
} from 'lucide-react';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Onboarding from './pages/Onboarding';
import FeaturePlaceholder from './pages/FeaturePlaceholder';

import ProtectedRoute from './components/common/ProtectedRoute';
import PublicRoute from './components/common/PublicRoute';
import ProfileGuard from './components/common/ProfileGuard';

import AppLayout from './components/layout/AppLayout';

import './App.css';

function App() {
  return (
    <Routes>

      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <ProfileGuard key="onboarding" onboardingOnly>
              <Onboarding />
            </ProfileGuard>
          </ProtectedRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <ProfileGuard key="workspace">
              <AppLayout />
            </ProfileGuard>
          </ProtectedRoute>
        }
      >

        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        <Route
          path="/learning-studio"
          element={
            <FeaturePlaceholder
              title="Learning Studio"
              description="Generate personalized AI learning content."
              icon={Sparkles}
            />
          }
        />

        <Route
          path="/quiz-centre"
          element={
            <FeaturePlaceholder
              title="Quiz Centre"
              description="Practice, assess and strengthen your understanding."
              icon={ClipboardCheck}
            />
          }
        />

        <Route
          path="/knowledge-library"
          element={
            <FeaturePlaceholder
              title="Knowledge Library"
              description="Build your personal collection of study materials."
              icon={Library}
            />
          }
        />

        <Route
          path="/my-learning"
          element={
            <FeaturePlaceholder
              title="My Learning"
              description="Revisit your lessons and assessment history."
              icon={BookOpen}
            />
          }
        />

        <Route
          path="/settings"
          element={
            <FeaturePlaceholder
              title="Settings"
              description="Manage your account and learning preferences."
              icon={Settings}
            />
          }
        />

      </Route>

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>
  );
}

export default App;