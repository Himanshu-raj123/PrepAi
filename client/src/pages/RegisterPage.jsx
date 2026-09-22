const RegisterPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Handle input changes
  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Client-side validation
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      toast.error('Please fill in all fields');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });

      const { token, user } = response.data;
      login(user, token);
      toast.success(`Account created! Welcome, ${user.name}! 🎉`);
      navigate('/dashboard');
    } catch (error) {
      const message = error.response?.data?.message || 'Registration failed. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Password strength indicator
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { label: '', color: '', width: '0%' };
    if (pwd.length < 6) return { label: 'Too short', color: '#dc2626', width: '20%' };
    if (pwd.length < 8) return { label: 'Weak', color: '#ea580c', width: '40%' };
    if (pwd.match(/[A-Z]/) && pwd.match(/[0-9]/)) return { label: 'Strong', color: '#16a34a', width: '100%' };
    if (pwd.length >= 8) return { label: 'Good', color: '#ca8a04', width: '70%' };
    return { label: '', color: '', width: '0%' };
  };

  const strength = getPasswordStrength(formData.password);

  return (
    <div className="mesh-bg min-h-screen flex items-center justify-center" style={{ padding: '24px' }}>
      <div className="slide-up" style={{ width: '100%', maxWidth: '440px' }}>

        {/* Card */}
        <div className="glass" style={{ padding: '40px', background: '#ffffff', borderColor: '#e2e8f0' }}>

          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '32px' }}>
            <div style={{
              width: '56px', height: '56px',
              background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
              borderRadius: '16px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '28px', margin: '0 auto 16px',
            }}>
              🚀
            </div>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
              Create your account
            </h1>
            <p style={{ color: '#475569', fontSize: '0.9rem' }}>
              Start preparing smarter with AI
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            {/* Name */}
            <div style={{ marginBottom: '18px' }}>
              <label className="inp-label">Full Name</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="inp"
                placeholder="John Doe"
                autoComplete="name"
                disabled={loading}
              />
            </div>

            {/* Email */}
            <div style={{ marginBottom: '18px' }}>
              <label className="inp-label">Email Address</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="inp"
                placeholder="you@example.com"
                autoComplete="email"
                disabled={loading}
              />
            </div>

            {/* Password */}
            <div style={{ marginBottom: '8px' }}>
              <label className="inp-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className="inp"
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  disabled={loading}
                  style={{ paddingRight: '48px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#64748b', fontSize: '18px',
                  }}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            {/* Password Strength Bar */}
            {formData.password && (
              <div style={{ marginBottom: '18px' }}>
                <div style={{
                  height: '4px', background: '#f1f5f9', borderRadius: '2px', marginBottom: '4px'
                }}>
                  <div style={{
                    height: '100%', width: strength.width, background: strength.color,
                    borderRadius: '2px', transition: 'all 0.3s ease',
                  }} />
                </div>
                <span style={{ fontSize: '0.75rem', color: strength.color, fontWeight: 600 }}>
                  {strength.label}
                </span>
              </div>
            )}

            {/* Confirm Password */}
            <div style={{ marginBottom: '28px' }}>
              <label className="inp-label">Confirm Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="inp"
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  disabled={loading}
                  style={{
                    paddingRight: '48px',
                    borderColor: formData.confirmPassword && formData.confirmPassword !== formData.password
                      ? '#ef4444' : '',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  style={{
                    position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#64748b', fontSize: '18px',
                  }}
                >
                  {showConfirm ? '🙈' : '👁️'}
                </button>
              </div>
              {formData.confirmPassword && formData.confirmPassword !== formData.password && (
                <p style={{ color: '#ef4444', fontSize: '0.8rem', marginTop: '4px', fontWeight: 500 }}>
                  Passwords do not match
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ width: '100%', padding: '14px', fontSize: '1rem' }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                  <span className="spin" style={{ display: 'inline-block' }}>⚙️</span> Creating Account...
                </span>
              ) : (
                '✨ Create Account'
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="divider" />

          {/* Login Link */}
          <p style={{ textAlign: 'center', color: '#475569', fontSize: '0.9rem' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: '#4f46e5', fontWeight: 700, textDecoration: 'none' }}>
              Sign in
            </Link>
          </p>
        </div>

        <p style={{ textAlign: 'center', marginTop: '20px' }}>
          <Link to="/" style={{ color: '#64748b', fontSize: '0.875rem', textDecoration: 'none', fontWeight: 500 }}>
            ← Back to home
          </Link>
        </p>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default RegisterPage;
