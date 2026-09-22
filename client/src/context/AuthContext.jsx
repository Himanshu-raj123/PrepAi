import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

// Create the Auth Context
const AuthContext = createContext(null);

// AuthProvider component - wraps the app and provides auth state globally
export const AuthProvider = ({ children }) => {
  // Initialize state from localStorage so user stays logged in on refresh
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true); // For initial auth check

  // On app load, verify the token is still valid by calling /api/auth/me
  useEffect(() => {
    const verifyToken = async () => {
      if (token) {
        try {
          const response = await api.get('/auth/me');
          // Update user data with fresh data from server
          setUser(response.data.user);
          localStorage.setItem('user', JSON.stringify(response.data.user));
        } catch (error) {
          // Token is invalid or expired - clear everything
          console.error('Token verification failed:', error.message);
          logout();
        }
      }
      setLoading(false);
    };

    verifyToken();
  }, []); // Run only once on mount

  /**
   * Login function - called after successful login API call
   * Saves user and token to state and localStorage
   */
  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', authToken);
  };

  /**
   * Logout function - clears all auth state and localStorage
   */
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  // The value object provided to all children via context
  const contextValue = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!user && !!token,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for easy access to auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
