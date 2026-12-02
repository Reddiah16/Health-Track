import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getApiErrorMessage } from '../services/api';

const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    full_name: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const registerData = {
        email: formData.email,
        username: formData.username,
        full_name: formData.full_name,
        password: formData.password,
      };
      await register(registerData);
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-modern">
      {/* Medical Background with Floating Icons */}
      <div className="medical-background">
        <div className="floating-icon" style={{ top: '10%', left: '10%', animationDelay: '0s' }}>+</div>
        <div className="floating-icon" style={{ top: '20%', right: '15%', animationDelay: '1s' }}>❤️</div>
        <div className="floating-icon" style={{ top: '60%', left: '8%', animationDelay: '2s' }}>💊</div>
        <div className="floating-icon" style={{ bottom: '15%', right: '10%', animationDelay: '1.5s' }}>🩺</div>
        <div className="floating-icon" style={{ top: '40%', right: '5%', animationDelay: '0.5s' }}>✚</div>
        <div className="floating-icon" style={{ bottom: '25%', left: '15%', animationDelay: '2.5s' }}>📈</div>
      </div>

      {/* Back to Home Button */}
      <Link to="/" className="back-to-home">
        ← Back to Home
      </Link>

      {/* Auth Card */}
      <div className="auth-card-modern">
        <div className="auth-logo-modern">
          <span className="logo-icon">+</span>
          <h2>HealthTrack</h2>
        </div>

        <h1 className="auth-title">Create Your Account</h1>
        <p className="auth-subtitle-modern">Start tracking your health symptoms today</p>

        {error && <div className="alert-error-modern">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form-modern">
          <div className="form-group-modern">
            <label htmlFor="full_name">Full Name</label>
            <input
              type="text"
              id="full_name"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              placeholder="John Doe"
              required
            />
          </div>

          <div className="form-group-modern">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="john@example.com"
              required
            />
          </div>

          <div className="form-group-modern">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="johndoe"
              minLength={3}
              required
            />
          </div>

          <div className="form-group-modern">
            <label htmlFor="password">Password</label>
            <div className="password-field-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                minLength={6}
                required
              />
              <button
                type="button"
                className="eye-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '○' : '●'}
              </button>
            </div>
            <small className="form-hint">Minimum 6 characters</small>
          </div>

          <div className="form-group-modern">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <div className="password-field-wrapper">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                className="eye-toggle-btn"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              >
                {showConfirmPassword ? '○' : '●'}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-modern btn-primary-modern" disabled={loading}>
            {loading ? (
              <span className="btn-loader">
                <span className="spinner"></span>
                Creating Account...
              </span>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        <div className="auth-footer-modern">
          <p>Already have an account? <Link to="/login" className="auth-link">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Register;
