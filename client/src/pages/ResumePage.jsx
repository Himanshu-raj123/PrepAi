import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { FileText, Plus, BarChart3, ArrowLeft, Edit2, Trash2 } from 'lucide-react';

/**
 * ResumePage Component (/resume)
 * Displays previous resume scan sessions as clickable cards.
 * Clicking a card opens the detailed analysis and AI chatbot on a sub-view.
 */
const formatMessageContent = (text) => {
  if (!text) return '';
  
  // 1. Remove duplicate consecutive lines
  const lines = text.split('\n');
  const uniqueLines = [];
  for (let i = 0; i < lines.length; i++) {
    const current = lines[i].trim();
    const previous = i > 0 ? lines[i - 1].trim() : null;
    // Skip duplicate lines
    if (current && current === previous) continue;
    uniqueLines.push(lines[i]);
  }
  let cleanedText = uniqueLines.join('\n');

  // Escape HTML tags to prevent XSS
  let html = cleanedText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
    
  // 2. Collapse double symbol glitches (e.g. '* *' to '*')
  html = html.replace(/\*\s*\*/g, '*');
  
  // 3. Collapse double numbering (e.g. '2. 2. text' to '2. text')
  html = html.replace(/(\d+)\.\s+\1\.\s+/g, '$1. ');
  
  // 4. Remove adjacent duplicate phrases (up to 5 words long)
  html = html.replace(/\b(\w+(?:\s+\w+){0,4})\b\s+\1\b/gi, '$1');

  // Clean trailing stars at the end of lines
  html = html.replace(/\s+\*$/gm, '');
    
  // 5. Headers: ### Title
  html = html.replace(/^[ \t]*###\s+(.*?)$/gm, '<h4 style="font-size: 15px; font-weight: 800; margin: 14px 0 6px; color: var(--text-primary); font-family: var(--font-sans);">$1</h4>');
  html = html.replace(/^[ \t]*##\s+(.*?)$/gm, '<h3 style="font-size: 17px; font-weight: 800; margin: 16px 0 8px; color: var(--text-primary); font-family: var(--font-sans);">$1</h3>');
  
  // 6. Bold: **text** -> <strong>text</strong>
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong style="font-weight: 700; color: var(--text-primary); font-family: var(--font-sans);">$1</strong>');
  
  // 7. Italics: *text* -> <em>text</em>
  html = html.replace(/\*(.*?)\*/g, '<em style="font-style: italic; opacity: 0.95;">$1</em>');
  
  // 8. Bullets: lines starting with * or - -> list item style
  html = html.replace(/^[ \t]*[\*\-]\s+(.*?)$/gm, '<div style="display: flex; gap: 8px; margin: 6px 0 6px 12px; font-family: var(--font-sans);"><span style="color: var(--accent-color);">•</span><span style="font-family: var(--font-sans);">$1</span></div>');
  
  // 9. Numbered lists: lines starting with digit. space
  html = html.replace(/^[ \t]*(\d+)\.\s+(.*?)$/gm, '<div style="display: flex; gap: 8px; margin: 6px 0 6px 12px; font-family: var(--font-sans);"><span style="color: var(--accent-color); font-weight: 700; font-family: var(--font-sans);">$1.</span><span style="font-family: var(--font-sans);">$2</span></div>');

  // 10. Code snippets: `code` -> monospace inline code
  html = html.replace(/`(.*?)`/g, '<code style="background: var(--bg-primary); padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 13px; border: 1px solid var(--border-color); color: var(--accent-color);">$1</code>');

  // 11. Line breaks
  html = html.replace(/\n\n/g, '<div style="height: 8px;"></div>');
  html = html.replace(/\n/g, '<br />');
  
  return html;
};

const ResumePage = () => {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Chat state
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  
  // Rename & Delete state
  const [renameResumeId, setRenameResumeId] = useState(null);
  const [renameResumeName, setRenameResumeName] = useState('');
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchResumes();
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory]);

  const fetchResumes = async (currentSelected = selectedResume) => {
    setLoading(true);
    try {
      const response = await api.get('/resume');
      const resumesList = response.data.resumes || [];
      setResumes(resumesList);
      
      // If we are currently displaying a selected resume, refresh its content in case we did a chat
      if (currentSelected) {
        const updated = resumesList.find(r => r._id === currentSelected._id);
        if (updated) {
          setSelectedResume(updated);
          setChatHistory(updated.chatHistory || []);
        }
      }
    } catch (error) {
      console.error('Failed to load resumes:', error.message);
    } finally {
      setLoading(false);
    }
  };

  const selectResume = (resume) => {
    setSelectedResume(resume);
    setChatHistory(resume.chatHistory || []);
  };

  const deselectResume = () => {
    setSelectedResume(null);
    setChatHistory([]);
    fetchResumes(null); // reload all and clear selected
  };

  const handleDeleteResume = async (e, id) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const openRenameResumeModal = (e, resume) => {
    e.stopPropagation();
    setRenameResumeId(resume._id);
    setRenameResumeName(resume.filename);
    setShowRenameModal(true);
  };

  const handleRenameResumeSubmit = async (e) => {
    e.preventDefault();
    if (!renameResumeName.trim()) {
      toast.error('Filename is required');
      return;
    }
    setRenaming(true);
    try {
      await api.put(`/resume/${renameResumeId}/rename`, { filename: renameResumeName });
      toast.success('Resume renamed successfully!');
      setShowRenameModal(false);
      fetchResumes(null);
    } catch (error) {
      toast.error('Failed to rename resume');
    } finally {
      setRenaming(false);
    }
  };

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!chatMessage.trim() || chatLoading || !selectedResume) return;

    const msgText = chatMessage;
    setChatMessage('');
    setChatLoading(true);

    // Optimistically update user message and add empty assistant message to stream into
    setChatHistory(prev => [
      ...prev,
      { role: 'user', content: msgText },
      { role: 'assistant', content: '' }
    ]);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/resume/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: msgText, resumeId: selectedResume._id }) // passing resumeId!
      });

      if (!response.ok) throw new Error('Failed to start stream');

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
            if (dataStr === '[ERROR]') throw new Error('API Stream Error');
            try {
              const parsed = JSON.parse(dataStr);
              if (parsed.token) {
                setChatHistory(prev => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  if (last && last.role === 'assistant') {
                    last.content += parsed.token;
                  }
                  return updated;
                });
              }
            } catch (err) {
              // Ignore parse errors of partial chunks
            }
          }
        }
      }
    } catch (error) {
      toast.error('Failed to get streaming response from AI coach.');
      setChatHistory(prev => prev.slice(0, -1));
    } finally {
      setChatLoading(false);
      // reload lists in background to persist chat message
      try {
        const response = await api.get('/resume');
        const resumesList = response.data.resumes || [];
        setResumes(resumesList);
        const updated = resumesList.find(r => r._id === selectedResume._id);
        if (updated) {
          setSelectedResume(updated);
        }
      } catch (err) {
        // Ignore background reload fail
      }
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* 1. HERO SECTION BANNER CARD */}
      <div className="hero-banner-card">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#ffffff', marginBottom: '8px', marginTop: 0 }}>
            {selectedResume ? '📄 Resume Analysis Detail' : '📄 Resume Optimization Hub'}
          </h2>
          <p style={{ fontSize: '16px', color: 'rgba(255,255,255,0.85)', maxWidth: '650px', marginBottom: '24px', lineHeight: 1.5, marginTop: 0 }}>
            {selectedResume 
              ? `Reviewing scan details for: ${selectedResume.filename}. Chat with your AI Career Coach below.`
              : 'Upload your resume PDF and match it against target job descriptions. Review keyword gaps, ATS compliance indices, and chat with AI Advisor.'
            }
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            {selectedResume ? (
              <button className="btn-secondary" onClick={deselectResume} style={{ background: '#ffffff', color: '#1e40af', border: 'none' }}>
                ← Back to Resume List
              </button>
            ) : (
              <>
                <button className="btn-primary" onClick={() => navigate('/resume/new')} style={{ background: '#ffffff', color: '#1e40af' }}>
                  <Plus size={16} />
                  Scan New Resume
                </button>
                <button className="btn-secondary" onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.25)' }}>
                  Back to Dashboard
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '80px' }}>
          <div className="spin" style={{ fontSize: '32px', color: 'var(--accent-color)' }}>⏳</div>
        </div>
      ) : selectedResume ? (
        /* Detailed card review layout */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Statistics row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
            <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{ background: 'var(--tag-bg-blue)', color: 'var(--tag-text-blue)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <BarChart3 size={20} />
              </div>
              <div>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>ATS Score</span>
                <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>{selectedResume.atsScore}%</div>
              </div>
            </div>

            <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{ background: 'var(--tag-bg-green)', color: 'var(--tag-text-green)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <FileText size={20} />
              </div>
              <div>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>JD Skill Match</span>
                <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>{selectedResume.matchScore}%</div>
              </div>
            </div>
          </div>

          {/* Side-by-side details and chat */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '32px', alignItems: 'stretch' }}>
            
            {/* Left: Summary Metrics */}
            <div className="glass-card" style={{ padding: '24px', background: 'var(--bg-card)', borderColor: 'var(--border-color)', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>📊 Profile Match Results</h3>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
                  ATS optimization scoring and job description analysis review.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 750, color: 'var(--text-primary)', textTransform: 'uppercase', marginBottom: '6px', margin: 0 }}>Profile Summary</h4>
                  <p style={{ fontSize: '16px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{selectedResume.summary}</p>
                </div>
                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 750, color: 'var(--text-primary)', textTransform: 'uppercase', marginBottom: '6px', margin: 0 }}>Interview Readiness Assessment</h4>
                  <p style={{ fontSize: '16px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{selectedResume.interviewReadiness}</p>
                </div>
              </div>
            </div>

            {/* Right: Advisor Chat */}
            <div className="glass-card" style={{ padding: '24px', background: 'var(--bg-card)', borderColor: 'var(--border-color)', display: 'flex', flexDirection: 'column', height: '480px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px', marginTop: 0 }}>
                💬 Resume Career Advisor Chat
              </h3>
              
              {/* Chat history */}
              <div style={{ flex: 1, overflowY: 'auto', paddingRight: '6px', display: 'flex', flexDirection: 'column', marginBottom: '12px' }}>
                {chatHistory.map((msg, i) => {
                  if (msg.role === 'system') return null;
                  return (
                    <div key={i} className={`chat-msg chat-msg-${msg.role === 'user' ? 'user' : 'ai'}`}>
                      <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '4px', fontWeight: 600 }}>
                        {msg.role === 'user' ? 'You' : 'Advisor'}
                      </div>
                      {msg.role === 'user' ? (
                        <p style={{ fontSize: '15px', whiteSpace: 'pre-wrap', margin: 0 }}>{msg.content}</p>
                      ) : (
                        <div 
                          style={{ fontSize: '15px', lineHeight: 1.6, color: 'var(--chat-msg-ai-text)' }} 
                          dangerouslySetInnerHTML={{ __html: formatMessageContent(msg.content) }} 
                        />
                      )}
                    </div>
                  );
                })}
                {chatLoading && (
                  <div className="chat-msg chat-msg-ai">
                    <span className="spin" style={{ display: 'inline-block', marginRight: '6px', color: 'var(--accent-color)' }}>⏳</span> Generating response...
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input Form */}
              <form onSubmit={handleChatSubmit} style={{ display: 'flex', gap: '10px' }}>
                <input
                  type="text"
                  className="inp"
                  placeholder="Ask about project additions, review tips..."
                  value={chatMessage}
                  onChange={e => setChatMessage(e.target.value)}
                  disabled={chatLoading}
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn-primary" disabled={chatLoading || !chatMessage.trim()} style={{ padding: '10px 16px' }}>
                  Send
                </button>
              </form>
            </div>

          </div>

        </div>
      ) : resumes.length > 0 ? (
        /* Grid of Clickable Cards showing all previous resume scan sessions */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            📋 Previous Resume Reviews & Chats
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
            {resumes.map((resume) => (
              <div 
                key={resume._id}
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
                <div onClick={() => selectResume(resume)} style={{ display: 'flex', flexDirection: 'column', gap: '16px', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ background: 'var(--tag-bg-blue)', color: 'var(--tag-text-blue)', width: '36px', height: '36px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FileText size={18} />
                    </div>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      <h4 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                        {resume.filename}
                      </h4>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        Scanned on {new Date(resume.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '4px' }}>
                    <div>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>ATS Score</span>
                      <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--accent-color)', marginTop: '2px' }}>{resume.atsScore}%</div>
                    </div>
                    <div style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '16px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>Match Score</span>
                      <div style={{ fontSize: '18px', fontWeight: 900, color: 'var(--tag-text-green)', marginTop: '2px' }}>{resume.matchScore}%</div>
                    </div>
                  </div>
                </div>

                {/* Non-clickable Actions Footer */}
                {deleteConfirmId === resume._id ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', justifyContent: 'space-between', marginTop: '4px', paddingTop: '12px', borderTop: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '12px', color: 'var(--tag-text-red)', fontWeight: 700 }}>Confirm delete?</span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button 
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            await api.delete(`/resume/${resume._id}`);
                            toast.success('Resume review deleted.');
                            setDeleteConfirmId(null);
                            fetchResumes(null);
                          } catch (error) {
                            toast.error('Failed to delete resume');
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
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button 
                        onClick={(e) => openRenameResumeModal(e, resume)}
                        className="btn-ghost" 
                        style={{ padding: '6px', fontSize: '12px', borderRadius: '6px' }}
                        title="Edit Filename"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button 
                        onClick={(e) => handleDeleteResume(e, resume._id)}
                        className="btn-ghost" 
                        style={{ padding: '6px', fontSize: '12px', borderRadius: '6px', color: 'var(--tag-text-red)' }}
                        title="Delete Resume"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div 
                      onClick={() => selectResume(resume)}
                      style={{ fontSize: '13px', color: 'var(--accent-color)', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Open Review & Chat →
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Empty scan state screen */
        <div className="glass-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)' }}>
          <FileText size={48} style={{ margin: '0 auto 16px', display: 'block', color: 'var(--text-secondary)', opacity: 0.5 }} />
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px', marginTop: 0 }}>
            No Resume Analysis Found
          </h3>
          <p style={{ fontSize: '16px', color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 20px', lineHeight: 1.5, marginTop: 0 }}>
            Upload your resume PDF and match it against target job roles to analyze ATS optimization, skill gaps, and chat with AI advisor coach.
          </p>
          <button className="btn-primary" onClick={() => navigate('/resume/new')}>
            Start First Upload
          </button>
        </div>
      )}

      {/* Rename Resume Modal */}
      {showRenameModal && (
        <div className="modal-overlay" onClick={() => !renaming && setShowRenameModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>✏️ Rename Resume File</h3>
              <button 
                onClick={() => setShowRenameModal(false)} 
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '18px' }}
                disabled={renaming}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleRenameResumeSubmit}>
              <div style={{ marginBottom: '20px' }}>
                <label className="inp-label">Resume Filename</label>
                <input 
                  type="text" 
                  className="inp" 
                  value={renameResumeName}
                  onChange={e => setRenameResumeName(e.target.value)}
                  placeholder="e.g. Resume_React_Developer.pdf"
                  disabled={renaming}
                  required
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
                  disabled={renaming || !renameResumeName.trim()}
                >
                  {renaming ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default ResumePage;
