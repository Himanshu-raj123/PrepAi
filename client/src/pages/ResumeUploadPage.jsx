import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import api from '../utils/api';
import { ArrowLeft, UploadCloud } from 'lucide-react';

/**
 * ResumeUploadPage Component (/resume/new)
 * Dedicated page for uploading a PDF resume and job description.
 */
const ResumeUploadPage = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected && selected.type === 'application/pdf') {
      setFile(selected);
    } else {
      toast.error('Please select a valid PDF file.');
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please upload a PDF resume file.');
      return;
    }

    setLoading(true);
    const toastId = toast.loading('📑 Extracting text and matching with JD...');
    
    try {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('jobDescription', jobDescription);

      await api.post('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('Resume analyzed successfully! 🎉', { id: toastId });
      setFile(null);
      navigate('/resume');
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to parse resume PDF.';
      toast.error(msg, { id: toastId });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* 1. HERO SECTION BANNER CARD */}
      <div className="hero-banner-card">
        <div style={{ position: 'relative', zIndex: 2 }}>
          <h2 style={{ fontSize: '32px', fontWeight: 800, color: '#ffffff', marginBottom: '8px' }}>
            🔍 Scan & Optimize Resume
          </h2>
          <p style={{ fontSize: '16px', color: '#bfdbfe', maxWidth: '650px', marginBottom: '24px', lineHeight: 1.5 }}>
            Upload your PDF resume and target Job Description. Our AI Llama scanner will review missing keywords and score fits.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn-secondary" onClick={() => navigate('/resume')} style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.25)' }}>
              <ArrowLeft size={16} style={{ marginRight: '6px' }} />
              Back to Analysis
            </button>
          </div>
        </div>
      </div>

      {/* 2. MAIN CONFIGURATION FORM WORKSPACE */}
      <div style={{ maxWidth: '760px', margin: '0 auto', width: '100%' }}>
        <div className="glass-card" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <form onSubmit={handleUploadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Drag & Drop Box */}
            <div>
              <label className="inp-label">Resume PDF File *</label>
              <div style={{
                border: '2px dashed var(--border-color)',
                borderRadius: '12px',
                padding: '32px 24px',
                textAlign: 'center',
                background: 'var(--bg-primary)',
                cursor: 'pointer',
                position: 'relative',
                transition: 'border-color 0.2s'
              }}>
                <input 
                  type="file" 
                  accept=".pdf" 
                  onChange={handleFileChange}
                  style={{
                    position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer'
                  }}
                  disabled={loading}
                />
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px', color: 'var(--accent-color)' }}>
                  <UploadCloud size={32} />
                </div>
                <p style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: 700, margin: 0 }}>
                  {file ? `Selected file: ${file.name}` : 'Click or Drag & Drop PDF Resume'}
                </p>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '6px', margin: 0 }}>PDF files only (Max 5MB)</p>
              </div>
            </div>

            {/* Target Job Description */}
            <div>
              <label className="inp-label">Target Job Description (Optional)</label>
              <textarea
                className="inp"
                rows="6"
                value={jobDescription}
                onChange={e => setJobDescription(e.target.value)}
                placeholder="Paste the target job description to match skills, highlights, and scan for missing keywords..."
                disabled={loading}
                style={{ resize: 'vertical' }}
              />
            </div>

            <button type="submit" className="btn-primary" disabled={loading || !file} style={{ padding: '14px', fontSize: '16px' }}>
              {loading ? 'Analyzing with AI Scanner...' : '🔍 Start Optimization Scan'}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
};

export default ResumeUploadPage;
