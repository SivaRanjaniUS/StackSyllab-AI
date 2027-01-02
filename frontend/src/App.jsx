
import {
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import LandingPage from './pages/LandingPage';
import GuestExperience from './pages/GuestExperience';

import LearningStudio from './pages/LearningStudio';
import KnowledgeLibrary from './pages/KnowledgeLibrary';
import QuizCentre from './pages/QuizCentre';
import MyLearning from './pages/MyLearning';

import Login from './pages/Login';
import Register from './pages/Register';
import CheckEmail from './pages/CheckEmail';
import VerifyEmail from './pages/VerifyEmail';
import ResendVerification from './pages/ResendVerification';

import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';

import Dashboard from './pages/Dashboard';
import Onboarding from './pages/Onboarding';
import Settings from './pages/Settings';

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
        path="/welcome"
        element={<LandingPage />}
      />

      <Route
        path="/explore"
        element={<GuestExperience />}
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
        path="/check-email"
        element={<CheckEmail />}
      />

      <Route
        path="/verify-email"
        element={<VerifyEmail />}
      />

      <Route
        path="/resend-verification"
        element={<ResendVerification />}
      />

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      <Route
        path="/reset-password"
        element={<ResetPassword />}
      />

      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <ProfileGuard
              key="onboarding"
              onboardingOnly
            >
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
          element={<LearningStudio />}
        />

        <Route
          path="/quiz-centre"
          element={<QuizCentre />}
        />

        <Route
          path="/knowledge-library"
          element={<KnowledgeLibrary />}
        />

        <Route
          path="/my-learning"
          element={<MyLearning />}
        />

        <Route
          path="/settings"
          element={<Settings />}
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
