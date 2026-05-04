import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import '../style/AuthForm.css';

const NODE_API = 'http://localhost:5000/api/auth';

const Login = ({ role = 'candidate' }) => {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const navigate  = useNavigate();
  const location  = useLocation();

  const isRecruiter = role === 'recruiter' || location.pathname.includes('recruiter');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${NODE_API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Invalid email or password.');
      }

      // Role check — candidate trying recruiter login ya vice versa
      if (isRecruiter && data.user.role !== 'recruiter') {
        throw new Error('This account is not a recruiter account.');
      }
      if (!isRecruiter && data.user.role !== 'candidate') {
        throw new Error('This account is not a candidate account.');
      }

      // Save token + user
      localStorage.setItem('token', data.token);
      localStorage.setItem(data.user.role, JSON.stringify(data.user));

      navigate(isRecruiter ? '/recruiter/dashboard' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = 'http://localhost:5000/auth/google';
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-image-panel" />

      <div className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-icon">{isRecruiter ? '🏢' : '👤'}</div>
            <h2>{isRecruiter ? 'Recruiter Login' : 'Candidate Login'}</h2>
            <p>Welcome back! Please sign in to continue.</p>
          </div>

          {error && <div className="auth-error">⚠️ {error}</div>}

          <form onSubmit={handleLogin} className="auth-form">
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-auth" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="auth-divider"><span>or</span></div>

          <button className="btn-google" onClick={handleGoogleLogin}>
            <img
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
              alt="Google" width={20}
            />
            Continue with Google
          </button>

          <div className="auth-footer">
            Don't have an account?{' '}
            <Link to={isRecruiter ? '/recruiter/register' : '/candidate/register'}>
              Sign Up
            </Link>
          </div>
          <div className="auth-back">
            <Link to="/">← Back to Home</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
