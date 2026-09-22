import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { ChevronLeft, Play, ArrowLeft } from 'lucide-react';

/**
 * New Interview Page (/interview/new)
 * Configures mock interview based on subjects, difficulty, experience, and range.
 */
const NewInterviewPage = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    jobRole: '',
    techStack: '',
    experience: '1-3',
    totalQuestions: '10',
  });
  const [selectedSubject, setSelectedSubject] = useState('React');
  const [loading, setLoading] = useState(false);
  const [customRole, setCustomRole] = useState(false);
  const [isCustomQuestions, setIsCustomQuestions] = useState(false);

  // Predefined subjects
  const subjectsList = [
    'Java', 'C++', 'Python', 'JavaScript', 'React', 
    'Node.js', 'Express', 'MongoDB', 'SQL', 'DBMS', 
    'OS', 'CN', 'OOP', 'HR', 'System Design'
  ];

  // Predefined popular roles mapping
  const roleSuggestions = {
    'Java': 'Java Developer',
    'C++': 'Software Engineer (C++)',
    'Python': 'Backend Python Engineer',
    'JavaScript': 'JavaScript Developer',
    'React': 'React Frontend Developer',
    'Node.js': 'Backend Node.js Developer',
    'Express': 'Express Node.js Backend Engineer',
    'MongoDB': 'Database Engineer (MongoDB)',
    'SQL': 'SQL Database Administrator',
    'DBMS': 'Database Specialist',
    'OS': 'Systems Developer',
    'CN': 'Network Engineer',
    'OOP': 'Software Architect (OOP)',
    'HR': 'Technical Recruiter / Manager',
    'System Design': 'System Architect'
  };

  const handleSubjectSelect = (subj) => {
    setSelectedSubject(subj);
    setFormData(prev => ({
      ...prev,
      jobRole: roleSuggestions[subj] || `${subj} Developer`,
      techStack: subj
    }));
    setCustomRole(false);
  };

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const finalRole = formData.jobRole.trim() || `${selectedSubject} Developer`;
    const finalStack = formData.techStack.trim() || selectedSubject;

    setLoading(true);
    const toastId = toast.loading('🤖 Groq Llama generating custom interview questions...');
    try {
      const response = await api.post('/sessions', {
        jobRole: finalRole,
        techStack: finalStack,
        experience: formData.experience,
        totalQuestions: Number(formData.totalQuestions),
        description: `Subject Focus: ${selectedSubject}`
      });

      toast.success('Interview session is ready! 🎯', { id: toastId });
      navigate(`/interview/${response.data.session._id}`);
    } catch (error) {
      toast.dismiss(toastId);
      toast.error(error.response?.data?.message || 'Failed to create interview session.');
    } finally {
      setLoading(false);
    }
  };

  if (!formData.jobRole && selectedSubject) {
    setFormData(prev => ({
      ...prev,
      jobRole: roleSuggestions[selectedSubject],
      techStack: selectedSubject
    }));
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* 1. HERO SECTION BANNER CARD */}
      <div className="hero-banner-card">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#ffffff', marginBottom: '8px' }}>
            🎯 Setup Practice Session
          </h2>
          <p style={{ fontSize: '16px', color: '#bfdbfe', maxWidth: '650px', marginBottom: '24px', lineHeight: 1.5 }}>
            Configure your technical scope, questions complexity, and years of experience. Our AI will construct a custom descriptive, coding, and MCQ workspace test.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn-secondary" onClick={() => navigate('/interview')} style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.25)' }}>
              <ArrowLeft size={16} style={{ marginRight: '6px' }} />
              Back to History
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN CONFIGURATION FORM WORKSPACE */}
      <div style={{ maxWidth: '760px', margin: '0 auto', width: '100%' }}>
        <div className="glass-card" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <form onSubmit={handleSubmit}>

            {/* Subject selection */}
            <div style={{ marginBottom: '28px' }}>
              <label className="form-label">Core Subject *</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                {subjectsList.map(subj => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => handleSubjectSelect(subj)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '100px',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      border: selectedSubject === subj
                        ? '1px solid var(--accent-color)'
                        : '1px solid var(--border-color)',
                      background: selectedSubject === subj
                        ? 'var(--tag-bg-blue)'
                        : 'var(--bg-card)',
                      color: selectedSubject === subj ? 'var(--tag-text-blue)' : 'var(--text-secondary)',
                    }}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Job Role */}
            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label className="form-label" style={{ margin: 0 }}>Target Job Role *</label>
                <button
                  type="button"
                  onClick={() => setCustomRole(!customRole)}
                  style={{
                    background: 'none', border: 'none', color: 'var(--accent-color)',
                    fontSize: '14px', fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  {customRole ? 'Use default' : 'Edit role text'}
                </button>
              </div>
              
              {customRole ? (
                <input
                  type="text"
                  name="jobRole"
                  value={formData.jobRole}
                  onChange={handleChange}
                  className="inp"
                  placeholder="e.g. Senior Frontend Architect"
                  required
                />
              ) : (
                <div style={{
                  padding: '12px 14px',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '16px',
                  color: 'var(--text-primary)',
                  fontWeight: 600,
                  marginTop: '6px'
                }}>
                  {formData.jobRole}
                </div>
              )}
            </div>

            {/* Tech Stack */}
            <div style={{ marginBottom: '24px' }}>
              <label className="form-label">Tech Stack Keywords *</label>
              <input
                type="text"
                name="techStack"
                value={formData.techStack}
                onChange={handleChange}
                className="inp"
                placeholder="e.g., React hooks, Redux-Saga, Javascript modules"
                required
              />
            </div>

            {/* Experience Level */}
            <div style={{ marginBottom: '24px' }}>
              <label className="form-label">Years of Experience *</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                {[
                  { value: '0-1', label: '0–1 yr', sublabel: 'Fresher' },
                  { value: '1-3', label: '1–3 yrs', sublabel: 'Junior' },
                  { value: '3-5', label: '3–5 yrs', sublabel: 'Mid-Level' },
                  { value: '5+', label: '5+ yrs', sublabel: 'Senior' },
                ].map(exp => (
                  <button
                    key={exp.value}
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, experience: exp.value }))}
                    style={{
                      padding: '12px 8px', 
                      borderRadius: '10px', 
                      cursor: 'pointer',
                      transition: 'all 0.2s', 
                      textAlign: 'center',
                      border: formData.experience === exp.value
                        ? '2px solid var(--accent-color)'
                        : '1px solid var(--border-color)',
                      background: formData.experience === exp.value
                        ? 'var(--tag-bg-blue)'
                        : 'var(--bg-card)',
                    }}
                  >
                    <div style={{
                      fontWeight: 700, fontSize: '16px',
                      color: formData.experience === exp.value ? 'var(--tag-text-blue)' : 'var(--text-primary)',
                      marginBottom: '2px',
                    }}>
                      {exp.label}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {exp.sublabel}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Number of Questions */}
            <div style={{ marginBottom: '32px' }}>
              <label className="form-label">Number of Questions *</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '12px' }}>
                {[
                  { value: 5, label: '5' },
                  { value: 10, label: '10' },
                  { value: 15, label: '15' }
                ].map(q => {
                  const isSelected = !isCustomQuestions && Number(formData.totalQuestions) === q.value;
                  return (
                    <button
                      key={q.value}
                      type="button"
                      onClick={() => {
                        setIsCustomQuestions(false);
                        setFormData(prev => ({ ...prev, totalQuestions: String(q.value) }));
                      }}
                      style={{
                        padding: '16px 12px', borderRadius: '12px', cursor: 'pointer',
                        transition: 'all 0.2s', textAlign: 'center',
                        border: isSelected ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                        background: isSelected ? 'var(--tag-bg-blue)' : 'var(--bg-card)',
                      }}
                    >
                      <div style={{
                        fontSize: '22px', fontWeight: 800,
                        color: isSelected ? 'var(--tag-text-blue)' : 'var(--text-primary)',
                      }}>
                        {q.label}
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setIsCustomQuestions(true)}
                  style={{
                    padding: '16px 12px', borderRadius: '12px', cursor: 'pointer',
                    transition: 'all 0.2s', textAlign: 'center',
                    border: isCustomQuestions ? '2px solid var(--accent-color)' : '1px solid var(--border-color)',
                    background: isCustomQuestions ? 'var(--tag-bg-blue)' : 'var(--bg-card)',
                  }}
                >
                  <div style={{
                    fontSize: '18px', fontWeight: 800,
                    color: isCustomQuestions ? 'var(--tag-text-blue)' : 'var(--text-primary)',
                  }}>
                    Custom
                  </div>
                </button>
              </div>

              {isCustomQuestions && (
                <div className="slide-up">
                  <input
                    type="number"
                    min="1"
                    max="30"
                    className="inp"
                    value={formData.totalQuestions}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData(prev => ({ ...prev, totalQuestions: val }));
                    }}
                    onBlur={(e) => {
                      let num = Number(e.target.value) || 10;
                      num = Math.max(1, Math.min(30, num));
                      setFormData(prev => ({ ...prev, totalQuestions: String(num) }));
                    }}
                    placeholder="Enter custom count (1-30)"
                    style={{ marginTop: '8px' }}
                  />
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', display: 'block' }}>
                    Specify any count between 1 and 30 questions.
                  </span>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%', padding: '16px', fontSize: '16px' }}
            >
              {loading ? 'Crafting Interview Plan...' : '🎯 Generate Mock Practice'}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
};

export default NewInterviewPage;
