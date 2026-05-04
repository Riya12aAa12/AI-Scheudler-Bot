import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import '../style/AuthForm.css';

const NODE_API = 'http://localhost:5000/api/auth';

const Register = ({ role = 'candidate' }) => {
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  const isRecruiter = role === 'recruiter' || location.pathname.includes('recruiter');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${NODE_API}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          role: isRecruiter ? 'recruiter' : 'candidate',
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Registration failed.');
      }

      // Save token + user, auto-login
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
            <h2>{isRecruiter ? 'Recruiter Sign Up' : 'Candidate Sign Up'}</h2>
            <p>Create your account to get started.</p>
          </div>

          {error && <div className="auth-error">⚠️ {error}</div>}

          <form onSubmit={handleRegister} className="auth-form">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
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
                placeholder="Min. 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Confirm Password</label>
              <input
                type="password"
                placeholder="Re-enter password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-auth" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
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
            Already have an account?{' '}
            <Link to={isRecruiter ? '/recruiter/login' : '/candidate/login'}>
              Sign In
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

export default Register;
