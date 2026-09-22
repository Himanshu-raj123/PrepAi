import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';

// Components
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import SidebarLayout from './components/SidebarLayout';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import NewInterviewPage from './pages/NewInterviewPage';
import InterviewPage from './pages/InterviewPage';
import ReviewPage from './pages/ReviewPage';
import ResumePage from './pages/ResumePage';
import CareerPage from './pages/CareerPage';
import ProfilePage from './pages/ProfilePage';
import ProgressPage from './pages/ProgressPage';
import InterviewHistoryPage from './pages/InterviewHistoryPage';
import ResumeUploadPage from './pages/ResumeUploadPage';
import CareerConfigurePage from './pages/CareerConfigurePage';

/**
 * Main App Component
 * Sets up routing with React Router
 * Wraps everything in AuthProvider for global auth state
 */
function App() {
  return (
    <AuthProvider>
      <Router>
        {/* Toast notifications - styled for Light Theme */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: '#ffffff',
              color: '#0f172a',
              border: '1px solid #e2e8f0',
              borderRadius: '12px',
              backdropFilter: 'blur(16px)',
              fontSize: '0.9rem',
              fontFamily: 'Inter, system-ui, sans-serif',
              padding: '12px 16px',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.05)',
            },
            success: {
              iconTheme: { primary: '#16a34a', secondary: 'transparent' },
            },
            error: {
              iconTheme: { primary: '#dc2626', secondary: 'transparent' },
            },
          }}
        />

        {/* Navbar appears on public pages */}
        <Navbar />

        {/* Application Routes */}
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Routes - require authentication & sidebar navigation */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <DashboardPage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/resume"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <ResumePage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/resume/new"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <ResumeUploadPage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/career"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <CareerPage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/career/new"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <CareerConfigurePage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <ProfilePage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/progress"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <ProgressPage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <InterviewHistoryPage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/new"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <NewInterviewPage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/:id"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <InterviewPage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview/:id/review"
            element={
              <ProtectedRoute>
                <SidebarLayout>
                  <ReviewPage />
                </SidebarLayout>
              </ProtectedRoute>
            }
          />

          {/* Catch-all: redirect unknown routes to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
