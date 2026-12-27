import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import AILoader from './AILoader';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <AILoader
        title="Checking your session"
        message="Please wait a moment."
      />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default ProtectedRoute;