import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import api from '../utils/api';

/**
 * Activity Log Page (/activity-logs)
 * Displays user timeline activity details fetched from the backend.
 */
const ActivityLogPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const response = await api.get('/auth/logs');
      setLogs(response.data.logs || []);
    } catch (error) {
      console.error('Failed to fetch activity logs:', error.message);
      toast.error('Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  };

  const formatLogTime = (timeStr) => {
    const d = new Date(timeStr);
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };

  const getEventBadge = (event) => {
    switch (event) {
      case 'login': return <span className="tag tag-green" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>LOGIN</span>;
      case 'logout': return <span className="tag tag-red" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>LOGOUT</span>;
      case 'dashboard_visit': return <span className="tag tag-blue" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>VISIT</span>;
      case 'interview_creation': return <span className="tag" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>NEW TEST</span>;
      case 'question_attempt': return <span className="tag tag-yellow" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>ATTEMPT</span>;
      case 'coding_submission': return <span className="tag tag-yellow" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>CODE</span>;
      case 'resume_upload': return <span className="tag tag-green" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>RESUME</span>;
      case 'profile_update': return <span className="tag" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>UPDATE</span>;
      default: return <span className="tag" style={{ fontSize: '0.625rem', padding: '1px 6px' }}>LOG</span>;
    }
  };

  return (
    <div className="fade-in" style={{ padding: '20px 0' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              ⏳ Activity Logs
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '4px' }}>
              Detailed chronological history of your dashboard visits, profile edits, and mock interview attempts.
            </p>
          </div>
          <button className="btn-secondary" onClick={fetchLogs} disabled={loading}>
            🔄 Refresh Logs
          </button>
        </div>

        {/* Timeline Log Content Card */}
        <div className="glass-card" style={{ padding: '36px', background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '40px' }}>
              <div className="spin" style={{ fontSize: '24px', color: 'var(--accent-color)' }}>⏳</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {logs.map(log => (
                <div key={log._id} style={{
                  padding: '14px 18px',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  transition: 'all 0.2s'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    {getEventBadge(log.event)}
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                      {formatLogTime(log.createdAt)}
                    </span>
                  </div>
                  <p style={{ color: 'var(--text-primary)', fontWeight: 500, margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>
                    {log.details || 'Activity logged.'}
                  </p>
                </div>
              ))}
              
              {logs.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px' }}>
                  No logs recorded yet.
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default ActivityLogPage;
