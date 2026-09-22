import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute component
 * Wraps routes that require authentication
 * Redirects to /login if user is not authenticated
 * Shows a loading spinner during initial auth check
 */
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking authentication status
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center mesh-bg">
        <div className="text-center">
          <div className="relative w-16 h-16 mx-auto mb-4">
            <div
              className="absolute inset-0 rounded-full border-2 border-transparent pulse-glow"
              style={{
                borderTopColor: '#6366f1',
                borderRightColor: '#a78bfa',
                animation: 'spin 1s linear infinite',
              }}
            />
            <div
              className="absolute inset-2 rounded-full border-2 border-transparent"
              style={{
                borderBottomColor: '#38bdf8',
                animation: 'spin 0.8s linear infinite reverse',
              }}
            />
          </div>
          <p style={{ color: 'rgba(226, 232, 240, 0.5)', fontSize: '0.875rem' }}>
            Verifying authentication...
          </p>
        </div>
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // If not authenticated, redirect to login while preserving the intended destination
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // User is authenticated, render the protected page
  return children;
};

export default ProtectedRoute;
