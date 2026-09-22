import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import {
  Play,
  Upload,
  Settings2,
  Award,
  Zap,
  CheckCircle2,
  Code,
  ChevronRight,
  TrendingUp,
  Brain,
  Layers,
  Sparkles
} from 'lucide-react';

/**
 * DashboardPage Component (/dashboard)
 * Fully compliant with the production-ready SaaS design specs.
 */
const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await api.get('/dashboard');
      setStats(response.data.stats);
    } catch (error) {
      toast.error('Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  const handleResumeSession = () => {
    if (!stats || !stats.recentSessions || stats.recentSessions.length === 0) {
      navigate('/interview/new');
      return;
    }
    const pending = stats.recentSessions.find(s => s.status === 'pending');
    if (pending) {
      navigate(`/interview/${pending._id}`);
    } else {
      navigate(`/interview/${stats.recentSessions[0]._id}/review`);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '120px' }}>
        <div className="spin" style={{ fontSize: '32px', color: 'var(--accent-color)' }}>⏳</div>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* Welcome Header */}
      <div className="hero-banner-card">
        <h2 style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', margin: 0 }}>
          Welcome back, {user?.name || 'Candidate'}!
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '8px', margin: 0, maxWidth: '600px', lineHeight: 1.5 }}>
          Your technical readiness command center. Analyze resume keywords, launch mock practice coding challenges, or explore skill guidance roadmaps.
        </p>
      </div>

      {/* 4 Clickable Cards Grid matching sidebar items */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '24px' }}>
        
        {/* Card 1: Start Practice */}
        <div 
          onClick={() => navigate('/interview/new')}
          className="glass-card"
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '16px', 
            cursor: 'pointer', 
            transition: 'transform 0.2s, border-color 0.2s',
            border: '1px solid var(--border-color)',
            padding: '24px'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--accent-color)';
            e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-color)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: 'var(--tag-bg-blue)', color: 'var(--tag-text-blue)', width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Play size={18} fill="currentColor" />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Generate Interviews</h3>
          </div>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
            Configure and launch a new AI-powered technical mock interview.
          </p>
        </div>

        {/* Card 2: Optimize Resume */}
        <div 
          onClick={() => navigate('/resume/new')}
          className="glass-card"
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '16px', 
            cursor: 'pointer', 
            transition: 'transform 0.2s, border-color 0.2s',
            border: '1px solid var(--border-color)',
            padding: '24px'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--accent-color)';
            e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-color)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: 'var(--tag-bg-green)', color: 'var(--tag-text-green)', width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Upload size={18} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Resume Review</h3>
          </div>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
            Upload your resume PDF to scan for keywords and check your ATS match index.
          </p>
        </div>

        {/* Card 3: Count of Practices */}
        <div 
          onClick={() => navigate('/interview')}
          className="glass-card"
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '16px', 
            cursor: 'pointer', 
            transition: 'transform 0.2s, border-color 0.2s',
            border: '1px solid var(--border-color)',
            padding: '24px'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--accent-color)';
            e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-color)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: 'var(--tag-bg-blue)', color: 'var(--tag-text-blue)', width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Award size={18} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Mock Interviews</h3>
          </div>
          <div>
            <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--text-primary)' }}>
              {stats?.totalInterviews || 0}
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0', lineHeight: 1.3 }}>
              Total generated mock practices. Click to view history.
            </p>
          </div>
        </div>

        {/* Card 4: Progress */}
        <div 
          onClick={() => navigate('/progress')}
          className="glass-card"
          style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            gap: '16px', 
            cursor: 'pointer', 
            transition: 'transform 0.2s, border-color 0.2s',
            border: '1px solid var(--border-color)',
            padding: '24px'
          }}
          onMouseEnter={e => {
            e.currentTarget.style.borderColor = 'var(--accent-color)';
            e.currentTarget.style.transform = 'translateY(-4px)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.borderColor = 'var(--border-color)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: 'var(--tag-bg-yellow)', color: 'var(--tag-text-yellow)', width: '40px', height: '40px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={18} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Progress</h3>
          </div>
          <div>
            <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--text-primary)' }}>
              {stats?.codingAccuracy || 0}%
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0', lineHeight: 1.3 }}>
              Average coding accuracy score. Click to view analytics.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};

export default DashboardPage;
