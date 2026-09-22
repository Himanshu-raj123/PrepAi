import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../utils/api';

const InterviewPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currIndex, setCurrIndex] = useState(0);
  const [localAnswer, setLocalAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  
  // Side Panel State
  const [activeSidePanelQuestionIndex, setActiveSidePanelQuestionIndex] = useState(null);
  const [loadingChat, setLoadingChat] = useState(false);
  const [chatInputText, setChatInputText] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchSession();
  }, [id]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [session?.questions, activeSidePanelQuestionIndex]);

  // Synchronize localAnswer state when switching questions
  useEffect(() => {
    if (session && session.questions[currIndex]) {
      const q = session.questions[currIndex];
      setLocalAnswer(q.userAnswer || (q.type === 'Coding' || q.type === 'Debugging' ? q.codeTemplate : ''));
    }
  }, [currIndex, session]);

  const fetchSession = async () => {
    try {
      const response = await api.get(`/sessions/${id}`);
      setSession(response.data.session);
    } catch (error) {
      toast.error('Failed to load interview session');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const togglePin = async (e, qIndex) => {
    e.stopPropagation();
    try {
      const res = await api.patch(`/sessions/${id}/questions/${qIndex}/pin`);
      const newSession = { ...session };
      newSession.questions[qIndex].isPinned = res.data.isPinned;
      setSession(newSession);
      toast.success(res.data.isPinned ? 'Pinned question 📌' : 'Unpinned question');
    } catch (error) {
      toast.error('Failed to toggle pin');
    }
  };

  const openSidePanel = async (e, qIndex) => {
    e.stopPropagation();
    setActiveSidePanelQuestionIndex(qIndex);

    const qItem = session.questions[qIndex];
    if (!qItem.aiChat || qItem.aiChat.length === 0) {
      await sendChatMessage(qIndex, '');
    }
  };

  const closeSidePanel = () => {
    setActiveSidePanelQuestionIndex(null);
  };

  const sendChatMessage = async (qIndex, messageText = '') => {
    setLoadingChat(true);

    const newSession = { ...session };
    const qItem = newSession.questions[qIndex];
    if (!qItem.aiChat) qItem.aiChat = [];

    // Optimistically push user message
    if (messageText) {
      qItem.aiChat.push({ role: 'user', content: messageText });
    } else if (qItem.aiChat.length === 0) {
      qItem.aiChat.push({
        role: 'user',
        content: 'Please provide a highly detailed explanation for this question. Include deep dive concepts, real-world examples, and common pitfalls.'
      });
    }

    // Add empty assistant response to stream into
    qItem.aiChat.push({ role: 'assistant', content: '' });
    const assistantIndex = qItem.aiChat.length - 1;
    setSession({ ...newSession });

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/sessions/${id}/questions/${qIndex}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: messageText })
      });

      if (!response.ok) throw new Error('Failed to start tutor chat stream');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            const dataStr = trimmed.slice(6);
            if (dataStr === '[DONE]') break;
            if (dataStr === '[ERROR]') throw new Error('Tutor Chat Stream Error');
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.token) {
                setSession(prev => {
                  const updated = { ...prev };
                  const targetQ = updated.questions[qIndex];
                  if (targetQ && targetQ.aiChat && targetQ.aiChat[assistantIndex]) {
                    targetQ.aiChat[assistantIndex].content += parsed.token;
                  }
                  return updated;
                });
              }
            } catch (err) {
              // Ignore parsing errors of partial chunks
            }
          }
        }
      }
    } catch (error) {
      toast.error('Failed to get streaming reply from AI tutor');
      // Prune user and empty assistant messages if failed
      setSession(prev => {
        const updated = { ...prev };
        updated.questions[qIndex].aiChat = updated.questions[qIndex].aiChat.slice(0, -2);
        return updated;
      });
    } finally {
      setLoadingChat(false);
    }
  };

  const handleChatSubmit = (e) => {
    e.preventDefault();
    if (!chatInputText.trim() || loadingChat) return;
    const msg = chatInputText;
    setChatInputText('');
    sendChatMessage(activeSidePanelQuestionIndex, msg);
  };

  const handleAnswerSubmit = async (e) => {
    e.preventDefault();
    if (!localAnswer.trim() || submitting) return;

    setSubmitting(true);
    const toastId = toast.loading('🤖 AI scoring and grading your technical answer...');
    try {
      const response = await api.put(`/sessions/${id}/questions/${currIndex}/answer`, {
        userAnswer: localAnswer
      });

      const updatedSession = { ...session };
      updatedSession.questions[currIndex] = response.data.question;
      updatedSession.overallScore = response.data.overallScore;
      updatedSession.status = response.data.status;
      setSession(updatedSession);

      toast.success('Response evaluated and scored! 🎯', { id: toastId });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit response.', { id: toastId });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '120px' }}>
        <div className="spin" style={{ fontSize: '32px', color: 'var(--accent-color)' }}>⏳</div>
      </div>
    );
  }

  const currentQuestion = session.questions[currIndex];
  const totalQuestions = session.totalQuestions;
  const allAnswered = session.questions.every(q => q.isAnswered);

  return (
    <div className="fade-in" style={{ padding: '20px 0' }}>
      
      {/* Header Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Practice Mode: {session.jobRole}
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Topics: {session.techStack} · Experience: {session.experience} Years
          </p>
        </div>
        <button onClick={() => navigate('/interview')} className="btn-secondary">
          ← Back to Mock History
        </button>
      </div>

      {/* Progress Tracker Bar */}
      <div className="glass-card" style={{ padding: '20px', background: 'var(--bg-card)', borderColor: 'var(--border-color)', marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '8px' }}>
          <span>Question {currIndex + 1} of {totalQuestions}</span>
          <span>{session.questions.filter(q => q.isAnswered).length} / {totalQuestions} Answered</span>
        </div>
        <div style={{ height: '6px', background: 'var(--bg-primary)', borderRadius: '3px', overflow: 'hidden' }}>
          <div style={{
            height: '100%',
            width: `${((currIndex + 1) / totalQuestions) * 100}%`,
            background: 'var(--accent-color)',
            transition: 'width 0.3s ease'
          }} />
        </div>
      </div>

      {/* Active Question Box */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '24px', alignItems: 'flex-start' }}>
        
        {/* Workspace panel */}
        <div className="glass-card" style={{ padding: '32px', background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          
          {/* Question text & difficulty badge */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '20px' }}>
            <div>
              <span className={`tag ${currentQuestion.difficulty === 'Easy' ? 'tag-green' : currentQuestion.difficulty === 'Hard' ? 'tag-red' : 'tag-yellow'}`} style={{ marginBottom: '8px' }}>
                {currentQuestion.type} · {currentQuestion.difficulty}
              </span>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 750, color: 'var(--text-primary)', lineHeight: 1.5, marginTop: '4px' }}>
                {currentQuestion.questionText}
              </h3>
            </div>
            <button
              onClick={(e) => togglePin(e, currIndex)}
              className="btn-ghost"
              style={{
                background: currentQuestion.isPinned ? 'var(--tag-bg-blue)' : 'transparent',
                borderColor: currentQuestion.isPinned ? 'var(--accent-color)' : 'var(--border-color)',
                color: currentQuestion.isPinned ? 'var(--tag-text-blue)' : 'var(--text-secondary)'
              }}
            >
              📌 {currentQuestion.isPinned ? 'Pinned' : 'Pin'}
            </button>
          </div>

          <div className="divider" style={{ margin: '0 0 24px 0' }} />

          {/* Form workspace dependencies by question type */}
          <form onSubmit={handleAnswerSubmit}>
            
            {/* MCQ Option lists */}
            {currentQuestion.type === 'MCQ' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                {currentQuestion.options.map((opt, oidx) => {
                  const isSelected = localAnswer === opt;
                  return (
                    <div
                      key={oidx}
                      onClick={() => !currentQuestion.isAnswered && setLocalAnswer(opt)}
                      style={{
                        padding: '14px 18px',
                        borderRadius: '10px',
                        border: isSelected ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                        background: isSelected ? 'var(--tag-bg-blue)' : 'var(--bg-card)',
                        cursor: currentQuestion.isAnswered ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        transition: 'all 0.2s'
                      }}
                    >
                      <input 
                        type="radio" 
                        name="mcqOpt"
                        checked={isSelected}
                        onChange={() => {}}
                        disabled={currentQuestion.isAnswered}
                        style={{ accentColor: 'var(--accent-color)', width: '16px', height: '16px' }}
                      />
                      <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 600 }}>{opt}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Descriptive / Scenario Textbox */}
            {(currentQuestion.type === 'Descriptive' || currentQuestion.type === 'Scenario-based') && (
              <div style={{ marginBottom: '24px' }}>
                <label className="inp-label">Your Response</label>
                <textarea
                  className="inp"
                  rows="6"
                  value={localAnswer}
                  onChange={(e) => setLocalAnswer(e.target.value)}
                  placeholder="Type your technical explanation here (aim for at least 3-4 sentences)..."
                  disabled={currentQuestion.isAnswered || submitting}
                  style={{ resize: 'none' }}
                />
              </div>
            )}

            {/* Coding / Debugging Workspace editor */}
            {(currentQuestion.type === 'Coding' || currentQuestion.type === 'Debugging') && (
              <div style={{ marginBottom: '24px' }}>
                <label className="inp-label">Code Workspace</label>
                <textarea
                  className="inp"
                  rows="10"
                  value={localAnswer}
                  onChange={(e) => setLocalAnswer(e.target.value)}
                  disabled={currentQuestion.isAnswered || submitting}
                  style={{
                    fontFamily: 'Courier New, Courier, monospace',
                    fontSize: '0.85rem',
                    background: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    borderColor: 'var(--border-color)',
                    whiteSpace: 'pre',
                    resize: 'vertical'
                  }}
                />
              </div>
            )}

            {/* Submit Action or Evaluation details */}
            {!currentQuestion.isAnswered ? (
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting || !localAnswer.trim()}
                style={{ width: '100%', padding: '12px' }}
              >
                {submitting ? 'Submitting response...' : '🚀 Submit and Evaluate Answer'}
              </button>
            ) : (
              <div style={{
                background: currentQuestion.aiScore >= 7 ? 'rgba(16, 185, 129, 0.06)' : currentQuestion.aiScore >= 5 ? 'rgba(245, 158, 11, 0.06)' : 'rgba(239, 68, 68, 0.06)',
                border: `1px solid ${currentQuestion.aiScore >= 7 ? '#10b981' : currentQuestion.aiScore >= 5 ? '#f59e0b' : '#ef4444'}`,
                borderRadius: '12px',
                padding: '20px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <span style={{ fontWeight: 800, fontSize: '1rem', color: currentQuestion.aiScore >= 7 ? '#10b981' : currentQuestion.aiScore >= 5 ? '#d97706' : '#ef4444' }}>
                    🤖 AI Score: {currentQuestion.aiScore} / 10
                  </span>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={(e) => openSidePanel(e, currIndex)}
                    style={{
                      background: currentQuestion.aiChat?.length > 1 ? 'rgba(16, 185, 129, 0.08)' : 'var(--tag-bg-blue)',
                      color: currentQuestion.aiChat?.length > 1 ? '#10b981' : 'var(--tag-text-blue)'
                    }}
                  >
                    View Tutor Chat
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.85rem' }}>
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>Strengths:</strong>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '2px', lineHeight: 1.5 }}>{currentQuestion.aiFeedback.strengths}</p>
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>Gaps/Errors:</strong>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '2px', lineHeight: 1.5 }}>{currentQuestion.aiFeedback.errors}</p>
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>Ideal Solution:</strong>
                    <pre style={{
                      fontFamily: 'Courier New, Courier, monospace',
                      background: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      padding: '12px',
                      borderRadius: '8px',
                      whiteSpace: 'pre-wrap',
                      marginTop: '4px',
                      color: 'var(--text-primary)',
                      fontSize: '0.8rem'
                    }}>{currentQuestion.aiFeedback.idealAnswer}</pre>
                  </div>
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>Improvement Suggestions:</strong>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '2px', lineHeight: 1.5 }}>{currentQuestion.aiFeedback.suggestions}</p>
                  </div>
                </div>
              </div>
            )}
          </form>

        </div>

        {/* Sidebar Nav selector */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="glass-card" style={{ padding: '20px', background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
            <h4 style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '12px' }}>Questions list</h4>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {session.questions.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrIndex(idx)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid',
                    borderColor: currIndex === idx ? 'var(--accent-color)' : 'var(--border-color)',
                    background: currIndex === idx ? 'var(--tag-bg-blue)' : q.isAnswered ? 'var(--bg-primary)' : 'var(--bg-card)',
                    color: currIndex === idx ? 'var(--tag-text-blue)' : 'var(--text-secondary)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span>Q{idx + 1} ({q.type})</span>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    {q.isPinned && <span>📌</span>}
                    {q.isAnswered ? <span style={{ color: '#10b981' }}>✓</span> : <span style={{ color: 'var(--text-secondary)' }}>•</span>}
                  </div>
                </button>
              ))}
            </div>

            {/* Overall Finish navigation */}
            {allAnswered && (
              <button
                className="btn-primary"
                onClick={() => navigate(`/interview/${session._id}/review`)}
                style={{ width: '100%', marginTop: '20px', padding: '12px' }}
              >
                🏁 View Overall Review
              </button>
            )}
          </div>
        </div>

      </div>

      {/* --- SIDE PANEL UI (AI TUTOR) --- */}
      {activeSidePanelQuestionIndex !== null && (
        <>
          <div className="side-panel-overlay" onClick={closeSidePanel} />
          <div className="side-panel">
            {/* Panel Header */}
            <div style={{ 
              padding: '24px', borderBottom: '1px solid var(--border-color)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', fontWeight: 800 }}>AI Tutor Coach</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Locked onto this question concept
                </p>
              </div>
              <button 
                onClick={closeSidePanel}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.2rem' }}
              >✕</button>
            </div>

            {/* Panel Chat Area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column' }}>
              {(!session.questions[activeSidePanelQuestionIndex].aiChat || session.questions[activeSidePanelQuestionIndex].aiChat.length === 0) && loadingChat ? (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '40px' }}>
                  <div className="spin" style={{ fontSize: '24px', marginBottom: '16px', color: 'var(--accent-color)' }}>⏳</div>
                  <p>Generating deep dive explanation...</p>
                </div>
              ) : (
                session.questions[activeSidePanelQuestionIndex].aiChat?.map((msg, i) => {
                  if (msg.role === 'system') return null;
                  return (
                    <div key={i} className={`chat-msg chat-msg-${msg.role === 'user' ? 'user' : 'ai'}`}>
                      <div style={{ fontSize: '0.75rem', opacity: 0.7, marginBottom: '6px', fontWeight: 600 }}>
                        {msg.role === 'user' ? 'You' : 'AI Tutor'}
                      </div>
                      <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                    </div>
                  );
                })
              )}
              
              {loadingChat && session.questions[activeSidePanelQuestionIndex].aiChat?.length > 0 && (
                 <div className="chat-msg chat-msg-ai">
                   <span className="spin" style={{ display: 'inline-block', marginRight: '6px', color: 'var(--accent-color)' }}>⏳</span> Generating response...
                 </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Panel Input Area */}
            <div style={{ padding: '20px', borderTop: '1px solid var(--border-color)', background: 'var(--bg-primary)' }}>
              <form onSubmit={handleChatSubmit} style={{ display: 'flex', gap: '10px' }}>
                <input 
                  type="text" 
                  className="inp" 
                  placeholder="Ask for an example code, logic details..."
                  value={chatInputText}
                  onChange={e => setChatInputText(e.target.value)}
                  disabled={loadingChat}
                />
                <button 
                  type="submit" 
                  className="btn-primary"
                  disabled={loadingChat || !chatInputText.trim()}
                  style={{ padding: '10px 16px' }}
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        </>
      )}

    </div>
  );
};

export default InterviewPage;
