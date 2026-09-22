import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { Plus, Award, ChevronRight, Edit2, Copy, Trash2, RotateCcw, BarChart3, HelpCircle, TrendingUp } from 'lucide-react';

/**
 * InterviewHistoryPage Component (/interview)
 * Lists all mock interview sessions and offers actions to resume/retry/duplicate/delete/rename.
 * Displayed in a gorgeous card layout to match the overall premium visual theme.
 */
const InterviewHistoryPage = () => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Rename states
  const [renameSessionId, setRenameSessionId] = useState(null);
  const [renameForm, setRenameForm] = useState({ jobRole: '', description: '' });
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const response = await api.get('/sessions');
      setSessions(response.data.sessions || []);
    } catch (error) {
      toast.error('Failed to load mock interview records');
    } finally {
      setLoading(false);
    }
  };

  const handleDuplicate = async (e, id) => {
    e.stopPropagation();
    try {
      await api.post(`/sessions/${id}/duplicate`);
      toast.success('Session duplicated! 📋');
      fetchSessions();
    } catch (error) {
      toast.error('Failed to duplicate session');
    }
  };

  const handleRetry = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('This will clear all your previous answers and restart the interview. Proceed?')) return;
    try {
      await api.put(`/sessions/${id}/retry`);
      toast.success('Interview restarted! 🎯');
      navigate(`/interview/${id}`);
    } catch (error) {
      toast.error('Failed to restart session');
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const openRenameModal = (e, session) => {
    e.stopPropagation();
    setRenameSessionId(session._id);
    setRenameForm({ jobRole: session.jobRole, description: session.description || '' });
    setShowRenameModal(true);
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renameForm.jobRole.trim()) {
      toast.error('Job Role title is required');
      return;
    }
    setRenaming(true);
    try {
      await api.put(`/sessions/${renameSessionId}/rename`, renameForm);
      toast.success('Session updated successfully!');
      setShowRenameModal(false);
      fetchSessions();
    } catch (error) {
      toast.error('Failed to rename session');
    } finally {
      setRenaming(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 7.5) return '#16a34a'; // success green
    if (score >= 5.0) return '#f59e0b'; // warning orange
    return '#dc2626'; // danger red
  };

  // Stats calculation
  const completedCount = sessions.filter(s => s.status === 'completed').length;
  let totalScore = 0;
  sessions.filter(s => s.status === 'completed').forEach(s => {
    totalScore += s.overallScore;
  });
  const avgScore = completedCount > 0 ? (totalScore / completedCount).toFixed(1) : '0.0';

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* 1. HERO SECTION BANNER CARD */}
      <div className="hero-banner-card">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#ffffff', marginBottom: '8px', marginTop: 0 }}>
            💼 Mock Practice Center
          </h2>
          <p style={{ fontSize: '16px', color: '#bfdbfe', maxWidth: '650px', marginBottom: '24px', lineHeight: 1.5, marginTop: 0 }}>
            Generate technical mock interview sets tailored to your stack keywords, review descriptive code gap summaries, and track your practice session archives.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn-primary" onClick={() => navigate('/interview/new')} style={{ background: '#ffffff', color: '#2563eb' }}>
              <Plus size={16} />
              Configure Practice Session
            </button>
            <button className="btn-secondary" onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.25)' }}>
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      {/* 2. STATISTICS ROW */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
        <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ background: 'var(--tag-bg-blue)', color: 'var(--tag-text-blue)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Award size={20} />
          </div>
          <div>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Total Sessions</span>
            <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>{sessions.length}</div>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ background: 'var(--tag-bg-green)', color: 'var(--tag-text-green)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <BarChart3 size={20} />
          </div>
          <div>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Completed Checks</span>
            <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>{completedCount}</div>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ background: 'var(--tag-bg-yellow)', color: 'var(--tag-text-yellow)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <TrendingUp size={20} style={{ color: 'var(--tag-text-yellow)' }} />
          </div>
          <div>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Average Score</span>
            <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>{avgScore} / 10</div>
          </div>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE */}
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div>
          <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            📋 Previous Practice Sessions
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
            Manage mock evaluations, resume pending trials, or edit metadata titles.
          </p>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
            <div className="spin" style={{ fontSize: '28px', color: 'var(--accent-color)' }}>⏳</div>
          </div>
        ) : sessions.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
            {sessions.map((session) => (
              <div 
                key={session._id}
                className="glass-card"
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '16px', 
                  border: '1px solid var(--border-color)',
                  padding: '20px',
                  transition: 'transform 0.2s, border-color 0.2s'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--accent-color)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                {/* Clickable Header and Stats */}
                <div 
                  onClick={() => {
                    if (session.status === 'pending') {
                      navigate(`/interview/${session._id}`);
                    } else {
                      navigate(`/interview/${session._id}/review`);
                    }
                  }} 
                  style={{ display: 'flex', flexDirection: 'column', gap: '16px', cursor: 'pointer' }}
                >
                  {/* Top: Header, Job Role, Date */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ 
                      background: session.status === 'completed' ? 'var(--tag-bg-green)' : 'var(--tag-bg-yellow)', 
                      color: session.status === 'completed' ? 'var(--tag-text-green)' : 'var(--tag-text-yellow)', 
                      width: '36px', 
                      height: '36px', 
                      borderRadius: '8px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center' 
                    }}>
                      <Award size={18} />
                    </div>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      <h4 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                        {session.jobRole}
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        Created on {new Date(session.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  </div>

                  {/* Middle Stack Badge & Details */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>Tech Stacks:</strong> {session.techStack}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>Questions:</strong> {session.totalQuestions} Qs
                    </div>
                  </div>

                  {/* Score & Status */}
                  <div style={{ display: 'flex', gap: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '4px' }}>
                    <div>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Status</span>
                      <div style={{ marginTop: '2px' }}>
                        {session.status === 'completed' ? (
                          <span className="tag tag-green" style={{ fontSize: '11px', padding: '1px 8px' }}>COMPLETED</span>
                        ) : (
                          <span className="tag tag-yellow" style={{ fontSize: '11px', padding: '1px 8px' }}>PENDING</span>
                        )}
                      </div>
                    </div>
                    <div style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '16px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Score</span>
                      <div style={{ fontSize: '18px', fontWeight: 900, color: getScoreColor(session.overallScore), marginTop: '2px' }}>
                        {session.status === 'completed' ? `${session.overallScore} / 10` : '—'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Non-clickable Actions Footer */}
                {deleteConfirmId === session._id ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', justifyContent: 'space-between', marginTop: '4px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--tag-text-red)', fontWeight: 700 }}>Confirm delete?</span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button 
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            await api.delete(`/sessions/${session._id}`);
                            toast.success('Session deleted.');
                            setDeleteConfirmId(null);
                            fetchSessions();
                          } catch (error) {
                            toast.error('Failed to delete session');
                          }
                        }}
                        className="btn-danger" 
                        style={{ padding: '4px 10px', fontSize: '12px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                      >
                        Yes
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteConfirmId(null);
                        }}
                        className="btn-secondary" 
                        style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '6px', cursor: 'pointer' }}
                      >
                        No
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button 
                        onClick={(e) => openRenameModal(e, session)}
                        className="btn-ghost" 
                        style={{ padding: '6px', fontSize: '12px', borderRadius: '6px' }}
                        title="Rename Session"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        onClick={(e) => handleDuplicate(e, session._id)}
                        className="btn-ghost" 
                        style={{ padding: '6px', fontSize: '12px', borderRadius: '6px' }}
                        title="Duplicate Session"
                      >
                        <Copy size={14} />
                      </button>
                      {session.status === 'completed' && (
                        <button 
                          onClick={(e) => handleRetry(e, session._id)}
                          className="btn-ghost" 
                          style={{ padding: '6px', fontSize: '12px', borderRadius: '6px', color: 'var(--tag-text-yellow)' }}
                          title="Restart Session"
                        >
                          <RotateCcw size={14} />
                        </button>
                      )}
                      <button 
                        onClick={(e) => handleDelete(e, session._id)}
                        className="btn-ghost" 
                        style={{ padding: '6px', fontSize: '12px', borderRadius: '6px', color: 'var(--tag-text-red)' }}
                        title="Delete Session"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div 
                      onClick={() => {
                        if (session.status === 'pending') {
                          navigate(`/interview/${session._id}`);
                        } else {
                          navigate(`/interview/${session._id}/review`);
                        }
                      }} 
                      style={{ fontSize: '13px', color: 'var(--accent-color)', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {session.status === 'completed' ? 'Review Result →' : 'Resume Practice →'}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)' }}>
            <Award size={48} style={{ margin: '0 auto 16px', display: 'block', color: 'var(--text-secondary)', opacity: 0.5 }} />
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', marginTop: 0 }}>
              No Mock Practice Found
            </h3>
            <p style={{ fontSize: '16px', color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 20px', lineHeight: 1.5, marginTop: 0 }}>
              Launch your technical practice session tailored to your stacks and keywords, and view archives.
            </p>
            <button className="btn-primary" onClick={() => navigate('/interview/new')}>
              Configure Practice Session
            </button>
          </div>
        )}
      </div>

      {/* Rename Modal */}
      {showRenameModal && (
        <div className="modal-overlay" onClick={() => !renaming && setShowRenameModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>✏️ Edit Interview Metadata</h2>
              <button 
                onClick={() => setShowRenameModal(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '20px' }}
                disabled={renaming}
              >✕</button>
            </div>

            <form onSubmit={handleRenameSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label className="inp-label">Job Role Title</label>
                <input 
                  type="text" className="inp" required
                  value={renameForm.jobRole}
                  onChange={e => setRenameForm({...renameForm, jobRole: e.target.value})}
                  placeholder="e.g. Frontend Engineer"
                  disabled={renaming}
                />
              </div>

              <div>
                <label className="inp-label">Description (Optional)</label>
                <input 
                  type="text" className="inp"
                  value={renameForm.description}
                  onChange={e => setRenameForm({...renameForm, description: e.target.value})}
                  placeholder="e.g. Preparing for coding assessment"
                  disabled={renaming}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button 
                  type="button" 
                  className="btn-secondary" 
                  onClick={() => setShowRenameModal(false)}
                  disabled={renaming}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn-primary" 
                  disabled={renaming || !renameForm.jobRole.trim()}
                >
                  {renaming ? 'Updating...' : 'Update Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default InterviewHistoryPage;
