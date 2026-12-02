import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { getApiErrorMessage } from '../services/api';

const Login = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(formData.username, formData.password);
      navigate('/dashboard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Login failed. Please check your credentials.'));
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

        <h1 className="auth-title">Welcome Back</h1>
        <p className="auth-subtitle-modern">Sign in to continue tracking your health</p>

        {error && <div className="alert-error-modern">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form-modern">
          <div className="form-group-modern">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Enter your username"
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
                placeholder="Enter your password"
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
          </div>

          <button type="submit" className="btn-modern btn-primary-modern" disabled={loading}>
            {loading ? (
              <span className="btn-loader">
                <span className="spinner"></span>
                Signing in...
              </span>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="auth-footer-modern">
          <p>Don't have an account? <Link to="/register" className="auth-link">Create one</Link></p>
        </div>
      </div>
    </div>
  );
};

export default Login;
