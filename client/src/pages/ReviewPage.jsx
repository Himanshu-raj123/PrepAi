import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../utils/api';

const ReviewPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedIndex, setExpandedIndex] = useState(null);

  useEffect(() => {
    fetchSession();
  }, [id]);

  const fetchSession = async () => {
    try {
      const response = await api.get(`/sessions/${id}`);
      setSession(response.data.session);
    } catch (error) {
      toast.error('Failed to load session review');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const toggleQuestion = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  const getScoreColor = (score) => {
    if (score >= 7.5) return '#16a34a';
    if (score >= 5) return '#ca8a04';
    return '#dc2626';
  };

  const getScoreBg = (score) => {
    if (score >= 7.5) return 'rgba(34, 197, 94, 0.06)';
    if (score >= 5) return 'rgba(234, 179, 8, 0.06)';
    return 'rgba(239, 68, 68, 0.06)';
  };

  const getScoreBorder = (score) => {
    if (score >= 7.5) return 'rgba(34, 197, 94, 0.15)';
    if (score >= 5) return 'rgba(234, 179, 8, 0.15)';
    return 'rgba(239, 68, 68, 0.15)';
  };

  const getScoreLabel = (score) => {
    if (score >= 9) return '🏆 Excellent';
    if (score >= 7.5) return '✅ Great';
    if (score >= 5) return '💪 Good';
    if (score >= 3) return '📚 Needs Work';
    return '❌ Poor';
  };

  const getOverallLabel = (score) => {
    if (score >= 8.5) return { emoji: '🏆', text: 'Outstanding Performance!', desc: 'You are technical interview-ready!' };
    if (score >= 7) return { emoji: '🌟', text: 'Great Performance!', desc: 'A few areas to polish, but you\'re well-prepared.' };
    if (score >= 5.5) return { emoji: '💪', text: 'Good Effort!', desc: 'Keep practicing to improve your scores.' };
    if (score >= 4) return { emoji: '📚', text: 'Needs Improvement', desc: 'Review the ideal answers and practice more.' };
    return { emoji: '🔄', text: 'Keep Practicing!', desc: 'Don\'t give up — practice makes perfect.' };
  };

  // Circular score chart component
  const ScoreCircle = ({ score, size = 120 }) => {
    const radius = (size / 2) - 10;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 10) * circumference;
    const color = getScoreColor(score);

    return (
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Background circle */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="#f1f5f9" strokeWidth="8"
        />
        {/* Score arc */}
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth="8"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
        />
      </svg>
    );
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '120px' }}>
        <div className="spin" style={{ fontSize: '32px' }}>⏳</div>
      </div>
    );
  }

  if (!session) return null;

  const answeredQuestions = session.questions.filter(q => q.isAnswered);
  const overallLabel = getOverallLabel(session.overallScore);

  const excellentCount = answeredQuestions.filter(q => q.aiScore >= 7.5).length;
  const goodCount = answeredQuestions.filter(q => q.aiScore >= 5 && q.aiScore < 7.5).length;
  const poorCount = answeredQuestions.filter(q => q.aiScore < 5).length;

  return (
    <div className="mesh-bg min-h-screen" style={{ padding: '40px 24px' }}>
      <div style={{ maxWidth: '860px', margin: '0 auto' }}>

        {/* Header */}
        <div className="slide-up" style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '48px', marginBottom: '12px' }}>{overallLabel.emoji}</div>
          <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
            Interview Review Summary
          </h1>
          <p style={{ color: '#64748b', fontSize: '0.95rem' }}>
            {session.jobRole} · {session.techStack} · {session.experience} Yrs Experience
          </p>
        </div>

        {/* Overall Score Circle Card */}
        <div className="glass-card slide-up" style={{
          padding: '36px', marginBottom: '32px', textAlign: 'center',
          background: '#ffffff',
          borderColor: '#e2e8f0',
        }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: '16px' }}>
            <ScoreCircle score={session.overallScore} size={130} />
            <div style={{
              position: 'absolute', top: '50%', left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center',
            }}>
              <div style={{ fontSize: '2.1rem', fontWeight: 900, color: getScoreColor(session.overallScore) }}>
                {session.overallScore}
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: 600 }}>out of 10</div>
            </div>
          </div>

          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
            {overallLabel.text}
          </h2>
          <p style={{ color: '#475569', fontSize: '0.925rem', marginBottom: '24px', maxWidth: '480px', margin: '0 auto 24px' }}>
            {overallLabel.desc}
          </p>

          {/* Distribution Counters */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#16a34a' }}>{excellentCount}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Great (7.5+)</div>
            </div>
            <div style={{ width: '1px', background: '#cbd5e1' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#ca8a04' }}>{goodCount}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Good (5–7.5)</div>
            </div>
            <div style={{ width: '1px', background: '#cbd5e1' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#dc2626' }}>{poorCount}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>Needs Work (&lt;5)</div>
            </div>
          </div>
        </div>

        {/* Detailed Question Review List */}
        <div style={{ marginBottom: '36px' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: '16px' }}>
            📋 Detailed QA Review ({answeredQuestions.length} Questions)
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {session.questions.map((question, index) => (
              <div
                key={index}
                className="glass-card"
                style={{
                  overflow: 'hidden',
                  background: '#ffffff',
                  borderColor: question.isAnswered ? getScoreBorder(question.aiScore) : '#cbd5e1',
                  transition: 'border-color 0.2s',
                }}
              >
                {/* Accordion Header */}
                <div
                  onClick={() => toggleQuestion(index)}
                  style={{
                    padding: '18px 20px',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                    background: expandedIndex === index ? '#fafbfd' : '#ffffff'
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <span style={{
                        fontSize: '0.72rem', fontWeight: 700, color: '#4f46e5',
                        background: 'rgba(79, 70, 229, 0.08)', padding: '3px 8px', borderRadius: '4px',
                        flexShrink: 0,
                      }}>
                        Q{index + 1} ({question.type})
                      </span>
                      {question.isAnswered && (
                        <span style={{
                          fontSize: '0.72rem', fontWeight: 700,
                          color: getScoreColor(question.aiScore),
                          background: getScoreBg(question.aiScore),
                          padding: '3px 8px', borderRadius: '4px', flexShrink: 0,
                        }}>
                          {getScoreLabel(question.aiScore)} · {question.aiScore}/10
                        </span>
                      )}
                    </div>
                    <p style={{
                      color: '#0f172a', fontSize: '0.925rem', fontWeight: 600,
                      lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis',
                      whiteSpace: expandedIndex === index ? 'normal' : 'nowrap',
                    }}>
                      {question.questionText}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
                    <span style={{
                      color: '#64748b', fontSize: '0.85rem',
                      transform: expandedIndex === index ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                    }}>
                      ▼
                    </span>
                  </div>
                </div>

                {/* Accordion Expandable Content */}
                {expandedIndex === index && question.isAnswered && (
                  <div className="fade-in" style={{ padding: '20px', borderTop: '1px solid #f1f5f9', background: '#fafbfd' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      
                      {/* User Answer */}
                      <div style={{
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px', padding: '14px',
                      }}>
                        <p style={{ fontSize: '0.72rem', color: '#4f46e5', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                          Your Answer
                        </p>
                        {question.type === 'Coding' || question.type === 'Debugging' ? (
                          <pre style={{
                            fontFamily: 'Courier New, Courier, monospace',
                            fontSize: '0.8rem', color: '#0f172a', background: '#f8fafc',
                            padding: '10px', borderRadius: '6px', overflowX: 'auto', margin: 0
                          }}>{question.userAnswer}</pre>
                        ) : (
                          <p style={{ color: '#334155', fontSize: '0.875rem', lineHeight: 1.6, margin: 0 }}>
                            {question.userAnswer || <em style={{ color: '#94a3b8' }}>No answer provided</em>}
                          </p>
                        )}
                      </div>

                      {/* AI Evaluation */}
                      <div style={{
                        background: getScoreBg(question.aiScore),
                        border: `1px solid ${getScoreBorder(question.aiScore)}`,
                        borderRadius: '10px', padding: '14px',
                      }}>
                        <p style={{ fontSize: '0.72rem', color: getScoreColor(question.aiScore), fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                          🤖 AI Feedback Evaluation
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.85rem' }}>
                          <p style={{ margin: 0, color: '#334155' }}><strong style={{ color: '#0f172a' }}>Strengths: </strong>{question.aiFeedback.strengths}</p>
                          <p style={{ margin: 0, color: '#334155' }}><strong style={{ color: '#0f172a' }}>Gaps/Errors: </strong>{question.aiFeedback.errors}</p>
                          <p style={{ margin: 0, color: '#334155' }}><strong style={{ color: '#0f172a' }}>Suggestions: </strong>{question.aiFeedback.suggestions}</p>
                        </div>
                      </div>

                      {/* Ideal Answer */}
                      <div style={{
                        background: 'rgba(99,102,241,0.06)',
                        border: '1px solid rgba(99,102,241,0.15)',
                        borderRadius: '10px', padding: '14px',
                      }}>
                        <p style={{ fontSize: '0.72rem', color: '#4f46e5', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                          🎓 Ideal Solution
                        </p>
                        {question.type === 'Coding' || question.type === 'Debugging' ? (
                          <pre style={{
                            fontFamily: 'Courier New, Courier, monospace',
                            fontSize: '0.8rem', color: '#0f172a', background: '#fafbfd',
                            padding: '10px', borderRadius: '6px', overflowX: 'auto', margin: 0
                          }}>{question.aiFeedback.idealAnswer}</pre>
                        ) : (
                          <p style={{ color: '#334155', fontSize: '0.875rem', lineHeight: 1.6, margin: 0 }}>
                            {question.aiFeedback.idealAnswer}
                          </p>
                        )}
                      </div>

                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Action button triggers */}
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate(`/interview/${id}`)}
            className="btn-secondary"
            style={{ padding: '14px 28px', fontSize: '0.95rem' }}
          >
            💬 Discuss Answers with AI Tutor
          </button>
          <button
            onClick={() => navigate('/interview/new')}
            className="btn-primary"
            style={{ padding: '14px 28px', fontSize: '0.95rem' }}
          >
            🔄 Start New Practice
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-secondary"
            style={{ padding: '14px 28px', fontSize: '0.95rem' }}
          >
            📋 Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReviewPage;
