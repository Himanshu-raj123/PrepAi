import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { ArrowLeft } from 'lucide-react';

/**
 * CareerConfigurePage Component (/career/new)
 * Dedicated page for customizing/refining the career roadmap with user feedback text.
 */
const CareerConfigurePage = () => {
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('');
  const [refining, setRefining] = useState(false);

  const handleRefineRoadmap = async (e) => {
    e.preventDefault();
    if (!feedback.trim()) {
      toast.error('Please describe what changes you would like to request.');
      return;
    }

    setRefining(true);
    const toastId = toast.loading('🤖 Adjusting your roadmaps and weekly schedules based on feedback...');
    try {
      await api.post('/career/refine', { feedback });
      toast.success('Roadmap refined successfully! 🚀', { id: toastId });
      setFeedback('');
      navigate('/career');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to refine career roadmaps.', { id: toastId });
    } finally {
      setRefining(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* 1. HERO SECTION BANNER CARD */}
      <div className="hero-banner-card">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#ffffff', marginBottom: '8px' }}>
            ⚙️ Adjust Guidance Roadmap
          </h2>
          <p style={{ fontSize: '16px', color: '#bfdbfe', maxWidth: '650px', marginBottom: '24px', lineHeight: 1.5 }}>
            Want to focus on distinct technologies, alter study targets, or redefine projects checklist? Tell our AI Mentor what to customize.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn-secondary" onClick={() => navigate('/career')} style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.25)' }}>
              <ArrowLeft size={16} style={{ marginRight: '6px' }} />
              Back to Guidance
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN CONFIGURATION FORM WORKSPACE */}
      <div style={{ maxWidth: '760px', margin: '0 auto', width: '100%' }}>
        <div className="glass-card" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
            📝 Specify Your Modifications
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.4 }}>
            Write down what to adjust in your plans. The AI advisor will rebuild your Study Roadmap, 7-Day Plan, and Projects suggestions accordingly.
          </p>

          <form onSubmit={handleRefineRoadmap} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <textarea
              className="inp"
              rows="6"
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
              placeholder="e.g. 'I want to focus entirely on Python, SQL, and database indexing backend topics. Remove React-specific references. Make it a 3-month roadmap.'"
              disabled={refining}
              style={{ resize: 'vertical' }}
            />
            <button type="submit" className="btn-primary" disabled={refining || !feedback.trim()} style={{ padding: '14px', fontSize: '16px' }}>
              {refining ? 'Refining Guidance Roadmaps...' : '⚡ Refine and Update Guidance'}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
};

export default CareerConfigurePage;
