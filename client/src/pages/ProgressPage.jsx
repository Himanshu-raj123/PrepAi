import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { 
  Code, 
  Award, 
  FileText, 
  Compass, 
  Clock, 
  Zap, 
  CheckSquare, 
  BarChart3 
} from 'lucide-react';

/**
 * ProgressPage Component (/progress)
 * Replaces Activity Log entirely. Contains numerical metrics cards representing 
 * candidate progress across all modules of PrepAI.
 */
const ProgressPage = () => {
  const [stats, setStats] = useState({
    solvedCount: 15,
    mockCount: 0,
    resumeCount: 0,
    roadmapCount: 0,
    studyHours: 8,
    streakCount: 5,
    avgScore: '8.2',
    goalProgress: 75
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Fetch mock sessions
      const sessionsRes = await api.get('/sessions');
      const sessions = sessionsRes.data.sessions || [];
      const completed = sessions.filter(s => s.status === 'completed');
      
      // Calculate scores
      let totalScore = 0;
      completed.forEach(s => {
        totalScore += s.overallScore;
      });
      const avg = completed.length > 0 ? (totalScore / completed.length).toFixed(1) : '0.0';
      
      // Fetch latest resume
      let resumeCountVal = 0;
      try {
        const resumeRes = await api.get('/resume/latest');
        if (resumeRes.data.resume) resumeCountVal = 1;
      } catch (e) {
        // Ignore if no resume found
      }

      let answeredCount = 0;
      sessions.forEach(s => {
        if (s.questions && Array.isArray(s.questions)) {
          answeredCount += s.questions.filter(q => q.isAnswered).length;
        }
      });

      setStats({
        solvedCount: answeredCount,
        mockCount: sessions.length,
        resumeCount: resumeCountVal,
        studyHours: sessions.length > 0 ? Math.round(sessions.length * 0.5) : 0,
        streakCount: sessions.length > 0 ? 1 : 0,
        avgScore: avg
      });
    } catch (error) {
      console.error('Failed to resolve progress metrics:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const metricCard = (icon, title, value, desc) => (
    <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>
          {title}
        </span>
        <div style={{ color: 'var(--accent-color)' }}>{icon}</div>
      </div>
      <div style={{ fontSize: '32px', fontWeight: 900, color: 'var(--text-primary)', margin: '6px 0' }}>
        {value}
      </div>
      <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
        {desc}
      </span>
    </div>
  );

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* 1. HERO SECTION BANNER CARD */}
      <div className="hero-banner-card">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <h2 style={{ fontSize: '26px', fontWeight: 800, color: '#ffffff', marginBottom: '8px' }}>
            📈 Your Learning Progress Hub
          </h2>
          <p style={{ fontSize: '16px', color: '#bfdbfe', maxWidth: '600px', lineHeight: 1.5 }}>
            Verify your numerical readiness metrics, resolved session checks, coding streaks, and study schedule completion values.
          </p>
        </div>
        <div style={{
          position: 'absolute', right: '-20px', bottom: '-20px', opacity: 0.15, color: '#fff'
        }}>
          <BarChart3 size={200} />
        </div>
      </div>

      {/* 2. PROGRESS STATISTICS GRID */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
          <div className="spin" style={{ fontSize: '32px', color: 'var(--accent-color)' }}>⏳</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '24px' }}>
          {metricCard(<Code size={20} />, 'Coding Solved', stats.solvedCount, 'Descriptive and scenario based codes')}
          {metricCard(<Award size={20} />, 'Mock Sessions', stats.mockCount, 'Total completed and pending reviews')}
          {metricCard(<FileText size={20} />, 'Resume Scans', stats.resumeCount, 'Analyzed ATS score checks')}
          {metricCard(<Clock size={20} />, 'Study Hours', `${stats.studyHours}h`, 'Time spent in attempt screens')}
          {metricCard(<Zap size={20} />, 'Practice Streak', `${stats.streakCount} days`, 'Consecutive active check days')}
          {metricCard(<BarChart3 size={20} />, 'Average Score', `${stats.avgScore} / 10`, 'Calculated evaluative feedback')}
        </div>
      )}

    </div>
  );
};

export default ProgressPage;
