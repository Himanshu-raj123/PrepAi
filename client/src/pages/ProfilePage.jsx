import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Settings, Shield, User, ArrowLeft } from 'lucide-react';

/**
 * Profile Page (/profile)
 * Allows users to update their profile credentials.
 */
const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, login } = useAuth();
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    password: '',
    confirmPassword: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);

  useEffect(() => {
    fetchSessionCount();
  }, []);

  const fetchSessionCount = async () => {
    try {
      const response = await api.get('/sessions');
      setSessionCount(response.data.sessions?.length || 0);
    } catch (e) {
      // Ignore
    }
  };

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email) {
      toast.error('Name and Email are required.');
      return;
    }

    if (formData.password) {
      if (formData.password.length < 6) {
        toast.error('Password must be at least 6 characters.');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        toast.error('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        email: formData.email
      };
      if (formData.password) {
        payload.password = formData.password;
      }

      const res = await api.put('/auth/profile', payload);
      
      // Update Context
      const token = localStorage.getItem('token');
      login(res.data.user, token);
      
      toast.success('Profile credentials updated! 🎉');
      setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update credentials.');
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
            ⚙️ Account Settings & Profile
          </h2>
          <p style={{ fontSize: '16px', color: '#bfdbfe', maxWidth: '650px', marginBottom: '24px', lineHeight: 1.5 }}>
            Manage your credentials, update your full name, email profile focus stacks, or modify security password controls.
          </p>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn-secondary" onClick={() => navigate('/dashboard')} style={{ background: 'rgba(255, 255, 255, 0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.25)' }}>
              <ArrowLeft size={16} style={{ marginRight: '6px' }} />
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      {/* 2. STATISTICS ROW (NUMBERS ONLY) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
        <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ background: 'var(--tag-bg-blue)', color: 'var(--tag-text-blue)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <User size={20} />
          </div>
          <div>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>User Level</span>
            <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>Premium</div>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ background: 'var(--tag-bg-green)', color: 'var(--tag-text-green)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Shield size={20} />
          </div>
          <div>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Security Level</span>
            <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>Active</div>
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ background: 'var(--tag-bg-blue)', color: 'var(--tag-text-blue)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Settings size={20} />
          </div>
          <div>
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>Active Practices</span>
            <div style={{ fontSize: '26px', fontWeight: 900, color: 'var(--text-primary)', marginTop: '2px' }}>{sessionCount}</div>
          </div>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE */}
      <div style={{ maxWidth: '640px', margin: '0 auto', width: '100%' }}>
        <div className="glass-card" style={{ background: 'var(--bg-card)', borderColor: 'var(--border-color)' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '24px' }}>
            👤 Profile Credentials
          </h3>
          
          <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label className="inp-label">Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="inp"
                required
              />
            </div>

            <div>
              <label className="inp-label">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="inp"
                required
              />
            </div>

            <div>
              <label className="inp-label">New Password (Optional)</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Leave blank to keep current password"
                className="inp"
              />
            </div>

            {formData.password && (
              <div>
                <label className="inp-label">Confirm New Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-type new password"
                  className="inp"
                />
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '10px' }}>
              {loading ? 'Saving...' : '💾 Update Profile'}
            </button>
          </form>
        </div>
      </div>

    </div>
  );
};

export default ProfilePage;
