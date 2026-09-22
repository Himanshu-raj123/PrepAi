import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Landing Page (/)
 * Hero section, features list, and CTA buttons
 */

const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  const features = [
    {
      icon: '🤖',
      title: 'AI-Powered Questions',
      desc: 'Google Gemini generates tailored interview questions based on your role, stack, and experience level.',
    },
    {
      icon: '📊',
      title: 'Instant Feedback',
      desc: 'Get detailed AI feedback, scores out of 10, and ideal answers for every question you answer.',
    },
    {
      icon: '📈',
      title: 'Track Progress',
      desc: 'Review past sessions, track your scores over time, and identify areas for improvement.',
    },
    {
      icon: '🎯',
      title: 'Role-Specific Prep',
      desc: 'Customize for Frontend, Backend, Data Analyst, DevOps, and many more technical roles.',
    },
    {
      icon: '⚡',
      title: 'Real-Time Evaluation',
      desc: 'Answers are evaluated instantly by AI, giving you a score and constructive feedback.',
    },
    {
      icon: '🔒',
      title: 'Secure & Private',
      desc: 'Your sessions are protected with JWT authentication and stored securely in MongoDB.',
    },
  ];

  const stats = [
    { value: '50+', label: 'Tech Roles' },
    { value: '15', label: 'Questions/Session' },
    { value: '10', label: 'Score Points' },
    { value: '100%', label: 'AI-Powered' },
  ];

  return (
    <div className="mesh-bg min-h-screen">
      {/* Hero Section */}
      <section style={{ padding: '80px 24px 60px', maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
        
        {/* Badge */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(99, 102, 241, 0.08)',
          border: '1px solid rgba(99, 102, 241, 0.15)',
          borderRadius: '100px',
          padding: '6px 16px',
          marginBottom: '32px',
          color: '#4f46e5',
          fontSize: '0.85rem',
          fontWeight: 600,
        }}>
          <span>✨</span>
          <span>Powered by Groq & Llama 3.3 AI</span>
        </div>

        {/* Main Heading */}
        <h1 style={{
          fontSize: 'clamp(2.5rem, 6vw, 4rem)',
          fontWeight: 800,
          lineHeight: 1.1,
          marginBottom: '24px',
          letterSpacing: '-0.02em',
          color: '#0f172a',
        }}>
          Ace Your Next{' '}
          <span className="gradient-text">Tech Interview</span>
          <br />
          with AI Coaching
        </h1>

        {/* Subtitle */}
        <p style={{
          fontSize: 'clamp(1rem, 2.5vw, 1.15rem)',
          color: '#475569',
          maxWidth: '640px',
          margin: '0 auto 40px',
          lineHeight: 1.7,
        }}>
          Generate personalized interview questions, get instant AI feedback on your answers, 
          and track your progress — all powered by advanced AI models.
        </p>

        {/* CTA Buttons */}
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '60px' }}>
          <Link to={isAuthenticated ? '/dashboard' : '/register'} style={{ textDecoration: 'none' }}>
            <button className="btn-primary" style={{ fontSize: '1rem', padding: '14px 32px' }}>
              🚀 Start Practicing Free
            </button>
          </Link>
          {!isAuthenticated && (
            <Link to="/login" style={{ textDecoration: 'none' }}>
              <button className="btn-secondary" style={{ fontSize: '1rem', padding: '14px 32px' }}>
                Sign In
              </button>
            </Link>
          )}
        </div>

        {/* Stats Row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '16px',
          maxWidth: '700px',
          margin: '0 auto 80px',
        }}>
          {stats.map((stat, i) => (
            <div key={i} className="glass-card" style={{ padding: '20px 16px', textAlign: 'center' }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#4f46e5', marginBottom: '4px' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Preview Card */}
        <div className="glass-card" style={{
          padding: '32px',
          maxWidth: '800px',
          margin: '0 auto',
          textAlign: 'left',
          position: 'relative',
          overflow: 'hidden',
          background: '#ffffff',
          borderColor: 'rgba(0, 0, 0, 0.08)',
        }}>
          {/* Glow accent */}
          <div style={{
            position: 'absolute', top: '-50px', right: '-50px',
            width: '200px', height: '200px',
            background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
            borderRadius: '50%',
          }} />
          
          <div style={{ marginBottom: '20px' }}>
            <span style={{
              background: 'rgba(99,102,241,0.08)', color: '#4f46e5',
              padding: '4px 12px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700
            }}>
              Question 3 of 10
            </span>
          </div>
          
          <div style={{
            height: '6px', background: '#f1f5f9', borderRadius: '3px', marginBottom: '24px'
          }}>
            <div style={{
              height: '100%', width: '30%',
              background: 'linear-gradient(90deg, #4f46e5, #7c3aed)',
              borderRadius: '3px',
            }} />
          </div>

          <p style={{ color: '#0f172a', fontSize: '1.05rem', fontWeight: 700, marginBottom: '16px' }}>
            💬 Explain the difference between useCallback and useMemo in React. When would you use each?
          </p>
          
          <div style={{
            background: '#f8fafc', border: '1px solid #e2e8f0',
            borderRadius: '10px', padding: '16px', marginBottom: '20px',
            color: '#334155', fontSize: '0.9rem', lineHeight: 1.6,
          }}>
            "useCallback memoizes a function reference while useMemo memoizes a computed value..."
          </div>

          <div style={{
            background: 'rgba(34, 197, 94, 0.06)', border: '1px solid rgba(34, 197, 94, 0.15)',
            borderRadius: '10px', padding: '16px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{ color: '#166534', fontWeight: 800 }}>AI Feedback</span>
              <span style={{
                background: 'rgba(34, 197, 94, 0.15)', color: '#166534',
                padding: '2px 10px', borderRadius: '100px', fontSize: '0.8rem', fontWeight: 700
              }}>
                8/10
              </span>
            </div>
            <p style={{ color: '#334155', fontSize: '0.875rem', lineHeight: 1.6 }}>
              Excellent explanation! You correctly identified the core difference. Consider also mentioning 
              performance implications and when NOT to use them to avoid unnecessary complexity.
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section style={{ padding: '80px 24px', maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{
          textAlign: 'center', fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
          fontWeight: 800, marginBottom: '16px', letterSpacing: '-0.01em',
          color: '#0f172a'
        }}>
          Everything you need to prepared{' '}
          <span className="gradient-text">smarter</span>
        </h2>
        <p style={{
          textAlign: 'center', color: '#64748b',
          maxWidth: '500px', margin: '0 auto 56px', fontSize: '1rem',
        }}>
          PrepAI combines the power of AI with structured interview practice to maximize your success rate.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '20px',
        }}>
          {features.map((feature, index) => (
            <div
              key={index}
              className="glass-card"
              style={{
                padding: '28px',
                transition: 'all 0.3s ease',
                cursor: 'default',
                background: '#ffffff',
                borderColor: '#e2e8f0',
              }}
            >
              <div style={{
                width: '48px', height: '48px',
                background: 'rgba(79, 70, 229, 0.08)',
                borderRadius: '12px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '24px', marginBottom: '16px',
              }}>
                {feature.icon}
              </div>
              <h3 style={{ color: '#0f172a', fontWeight: 750, marginBottom: '10px', fontSize: '1.05rem' }}>
                {feature.title}
              </h3>
              <p style={{ color: '#475569', fontSize: '0.9rem', lineHeight: 1.6 }}>
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ padding: '80px 24px', textAlign: 'center' }}>
        <div className="glass-card" style={{
          maxWidth: '700px', margin: '0 auto', padding: '60px 40px',
          background: 'linear-gradient(135deg, rgba(79,70,229,0.06) 0%, rgba(124,58,237,0.03) 100%)',
          borderColor: 'rgba(99,102,241,0.15)',
        }}>
          <h2 style={{
            fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 800,
            marginBottom: '16px', letterSpacing: '-0.01em',
            color: '#0f172a'
          }}>
            Ready to land your{' '}
            <span className="gradient-text">dream job?</span>
          </h2>
          <p style={{ color: '#475569', marginBottom: '32px', fontSize: '1.05rem' }}>
            Join thousands of developers preparing with AI-powered mock interviews.
          </p>
          <Link to={isAuthenticated ? '/interview/new' : '/register'} style={{ textDecoration: 'none' }}>
            <button className="btn-primary" style={{ fontSize: '1.05rem', padding: '14px 36px' }}>
              🎯 Start Your First Interview
            </button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        textAlign: 'center', padding: '32px 24px',
        borderTop: '1px solid #e2e8f0',
        color: '#64748b', fontSize: '0.875rem',
        background: '#ffffff'
      }}>
        Built with ❤️ using React + Node.js + Groq Llama 3.3 &nbsp;·&nbsp; PrepAI © 2026
      </footer>
    </div>
  );
};

export default LandingPage;
