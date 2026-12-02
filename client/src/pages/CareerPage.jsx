import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { Compass, Settings2, Sparkles, BarChart3, HelpCircle, ArrowLeft } from 'lucide-react';
import { readAIStream } from '../utils/streamingChat';

/**
 * Career Page (/career)
 * Displays AI-tailored roadmaps, schedules, and projects in a clean view card layout.
 * Features an "Adjust Guidance" button to route to custom configuration fields.
 */
const CareerPage = () => {
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);
  const [activeTab, setActiveTab] = useState('study'); // study, interview, weekly, projects, revision
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchCareerPlan();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, chatOpen]);

  const fetchCareerPlan = async (forceRegenerate = false) => {
    if (forceRegenerate) {
      setRegenerating(true);
      toast.loading('🤖 Crafting your roadmaps and weekly schedules...', { id: 'regenerate' });
    } else {
      setLoading(true);
    }
    
    try {
      const response = await api.get(`/career${forceRegenerate ? '?regenerate=true' : ''}`);
      setPlan(response.data.plan);
      setChatHistory(response.data.plan.chatHistory || []);
      if (forceRegenerate) {
        toast.success('Career roadmaps generated successfully! 🏆', { id: 'regenerate' });
      }
    } catch (error) {
      toast.error('Failed to generate career plan', { id: 'regenerate' });
    } finally {
      setLoading(false);
      setRegenerating(false);
    }
  };

  const handleCareerChat = async (event) => {
    event.preventDefault();
    if (!chatMessage.trim() || chatLoading) return;

    const message = chatMessage.trim();
    setChatMessage('');
    setChatLoading(true);
    setChatHistory(previous => [
      ...previous,
      { role: 'user', content: message },
      { role: 'assistant', content: '' },
    ]);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${api.defaults.baseURL}/career/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(errorBody.message || `Career chat request failed (HTTP ${response.status}).`);
      }

      await readAIStream(response, (token) => {
        setChatHistory(previous => {
          const updated = [...previous];
          const last = updated[updated.length - 1];
          if (last?.role === 'assistant') last.content += token;
          return updated;
        });
      });
    } catch (error) {
      const errorMessage = error.message || 'AI mentor could not reply. Please retry.';
      toast.error(errorMessage);
      setChatHistory(previous => {
        const updated = [...previous];
        const last = updated[updated.length - 1];
        if (last?.role === 'assistant') {
          last.content = errorMessage;
          last.error = true;
        }
        return updated;
      });
    } finally {
      setChatLoading(false);
    }
  };

  /**
   * Safe text parser to render inline code `code` and bold **text** in React nodes.
   */
  const formatBoldAndCode = (text) => {
    if (!text) return '';
    const regex = /(\*\*.*?\*\*|`.*?`)/g;
    const splitParts = text.split(regex);
    
    return splitParts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={index} style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={index} style={{
            background: 'var(--bg-primary)',
            color: 'var(--accent-color)',
            padding: '2px 6px',
            borderRadius: '4px',
            fontFamily: 'Courier New, Courier, monospace',
            fontSize: '14px',
            fontWeight: 600
          }}>
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  /**
   * Helper function to render markdown text as beautiful HTML paragraphs & list items.
   */
  const renderMarkdown = (text) => {
    if (!text) return '';
    return text.split('\n').map((line, idx) => {
      const trimmed = line.trim();
      
      // Headers: # or ## or ###
      if (trimmed.startsWith('###')) {
        return <h4 key={idx} style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: '14px 0 8px' }}>{trimmed.replace('###', '').trim()}</h4>;
      }
      if (trimmed.startsWith('##')) {
        return <h3 key={idx} style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent-color)', margin: '20px 0 10px' }}>{trimmed.replace('##', '').trim()}</h3>;
      }
      if (trimmed.startsWith('#')) {
        return <h2 key={idx} style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', margin: '24px 0 12px' }}>{trimmed.replace('#', '').trim()}</h2>;
      }
      
      // Bullets: - or *
      if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        return (
          <div key={idx} style={{ display: 'flex', gap: '8px', margin: '6px 0 6px 14px', fontSize: '16px', color: 'var(--text-secondary)' }}>
            <div style={{ width: '6px', height: '6px', background: 'var(--accent-color)', borderRadius: '50%', flexShrink: 0, marginTop: '8px' }} />
            <span>{formatBoldAndCode(trimmed.replace(/^[-*]\s*/, ''))}</span>
          </div>
        );
      }

      if (!trimmed) {
        return <div key={idx} style={{ height: '8px' }} />;
      }

      return <p key={idx} style={{ fontSize: '16px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: '6px 0' }}>{formatBoldAndCode(trimmed)}</p>;
    });
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: '120px' }}>
        <div className="spin" style={{ fontSize: '32px', color: 'var(--accent-color)' }}>⏳</div>
      </div>
    );
  }

  const tabButton = (id, label, icon) => (
    <button
      onClick={() => setActiveTab(id)}
      style={{
        padding: '12px 20px',
        borderRadius: '10px',
        border: '1px solid',
        borderColor: activeTab === id ? 'rgba(37, 99, 235, 0.15)' : 'transparent',
        background: activeTab === id ? 'rgba(37, 99, 235, 0.06)' : 'var(--bg-card)',
        color: activeTab === id ? 'var(--tag-text-blue)' : 'var(--text-secondary)',
        fontWeight: 700,
        fontSize: '14px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        transition: 'all 0.2s',
        flex: '1',
        justifyContent: 'center',
        minWidth: '160px'
      }}
    >
      <span>{icon}</span>
      {label}
    </button>
  );

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* 1. HERO SECTION BANNER CARD */}
      <div className="hero-banner-card">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#ffffff', marginBottom: '8px' }}>
            🧭 Career Guidance & Roadmaps
          </h2>
          <p style={{ fontSize: '16px', color: '#bfdbfe', maxWidth: '650px', marginBottom: '24px', lineHeight: 1.5 }}>
            Verify your dynamically generated study schedules, technical roadmaps, custom developer projects, and receive structured personal advice from Groq AI.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn-primary" onClick={() => navigate('/career/new')} style={{ background: '#ffffff', color: '#2563eb' }}>
              <Settings2 size={16} />
              Adjust Guidance
            </button>
            <button className="btn-secondary" onClick={() => fetchCareerPlan(true)} disabled={regenerating} style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.25)' }}>
              🔄 {regenerating ? 'Regenerating...' : 'Regenerate Fresh'}
            </button>
          </div>
        </div>
      </div>

      {plan ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* 2. STATISTICS ROW (NUMBERS ONLY) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
            <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{ background: 'var(--tag-bg-blue)', color: 'var(--tag-text-blue)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Compass size={20} />
              </div>
              <div>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Roadmaps</span>
                <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>1 Active</div>
              </div>
            </div>

            <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <div style={{ background: 'var(--tag-bg-green)', color: 'var(--tag-text-green)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Sparkles size={20} />
              </div>
              <div>
                <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Project Ideas</span>
                <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>{(plan.projectSuggestions || plan.projectIdeas)?.length || 3}</div>
              </div>
            </div>
          </div>

          {/* 3. MAIN WORKSPACE RESPONSIVE TWO-COLUMN GRID */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: '32px', alignItems: 'flex-start' }}>
            
            {/* Left Column: Tab contents */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Tab Selector */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {tabButton('study', 'Study Roadmap', '📚')}
                {tabButton('interview', 'Interview Roadmap', '🎯')}
                {tabButton('weekly', '7-Day Plan', '📅')}
                {tabButton('projects', 'Projects Suggestions', '🛠️')}
                {tabButton('revision', 'Revision Focus', '💡')}
              </div>

              {/* Tab Card */}
              <div className="glass-card slide-up" style={{ padding: '24px', background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
                {activeTab === 'study' && (
                  <div>
                    <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '20px' }}>📚 Study Path Roadmap</h3>
                    <div>{renderMarkdown(plan.studyRoadmap)}</div>
                  </div>
                )}

                {activeTab === 'interview' && (
                  <div>
                    <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '20px' }}>🎯 Interview Preparation Roadmap</h3>
                    <div>{renderMarkdown(plan.interviewRoadmap)}</div>
                  </div>
                )}

                {activeTab === 'weekly' && (
                  <div>
                    <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '20px' }}>📅 7-Day Weekly Schedule</h3>
                    <div>{renderMarkdown(plan.weeklyLearningPlan)}</div>
                  </div>
                )}

                {activeTab === 'projects' && (
                  <div>
                    <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '20px' }}>🛠️ Customized Project Ideas</h3>
                    <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingLeft: '16px', marginTop: '16px' }}>
                      {(plan.projectSuggestions || plan.projectIdeas)?.map((proj, i) => (
                        <li key={i} style={{ fontSize: '16px', color: 'var(--text-secondary)', listStyleType: 'disc', lineHeight: 1.6 }}>
                          {formatBoldAndCode(proj)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeTab === 'revision' && (
                  <div>
                    <h3 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '20px' }}>💡 Core Concepts to Revise</h3>
                    <div>{renderMarkdown(plan.revisionSuggestions)}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: AI Mentor personal advice */}
            <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>🤖 AI Mentor Personal Guidance</h3>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  Recommendations tailored to your background.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ color: 'var(--accent-color)', flexShrink: 0 }}><HelpCircle size={18} /></div>
                <p style={{ fontSize: '16px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                  {formatBoldAndCode(plan.personalizedAdvice)}
                </p>
              </div>

              <button
                type="button"
                className="btn-primary"
                onClick={() => setChatOpen(true)}
                style={{ marginTop: '8px' }}
              >
                💬 Chat with AI Mentor
              </button>
            </div>

          </div>

        </div>
      ) : (
        <div className="glass-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)' }}>
          <Compass size={48} style={{ margin: '0 auto 16px', display: 'block', color: 'var(--text-secondary)', opacity: 0.5 }} />
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            No Guidance Roadmap Found
          </h3>
          <p style={{ fontSize: '16px', color: 'var(--text-secondary)', maxWidth: '400px', margin: '0 auto 20px', lineHeight: 1.5 }}>
            Generate your personalized learning study path, custom weekly targets and coding projects list.
          </p>
          <button className="btn-primary" onClick={() => navigate('/career/new')}>
            Start Guidance Setup
          </button>
        </div>
      )}

      {chatOpen && (
        <div className="glass-card" style={{ position: 'fixed', right: '24px', bottom: '24px', width: '390px', maxWidth: 'calc(100vw - 48px)', height: '520px', zIndex: 60, display: 'flex', flexDirection: 'column', padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <strong>Career AI Mentor</strong>
            <button type="button" onClick={() => setChatOpen(false)}>✕</button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {chatHistory.filter(item => item.role !== 'system').map((item, index) => (
              <div key={index} style={{ alignSelf: item.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', padding: '10px 12px', borderRadius: '10px', background: item.role === 'user' ? 'var(--accent-color)' : 'var(--bg-primary)', color: item.role === 'user' ? '#fff' : 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                {item.content}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <form onSubmit={handleCareerChat} style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <input className="inp" value={chatMessage} onChange={event => setChatMessage(event.target.value)} placeholder="Ask about your roadmap..." disabled={chatLoading} />
            <button type="submit" className="btn-primary" disabled={chatLoading || !chatMessage.trim()}>Send</button>
          </form>
        </div>
      )}

    </div>
  );
};

export default CareerPage;
