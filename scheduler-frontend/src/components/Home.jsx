import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../style/Home.css';

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="home-wrapper">
      {/* Background blobs */}
      <div className="blob blob-1" />
      <div className="blob blob-2" />

      <div className="home-card">
        {/* Logo / Icon */}
        <div className="home-logo">🗓️</div>

        <h1 className="home-title">AI Interview Scheduler</h1>
        <p className="home-subtitle">
          Smart scheduling powered by AI — book, reschedule, and manage interviews effortlessly.
        </p>

        <div className="home-divider" />

        <div className="home-buttons">
          {/* Candidate Section */}
          <div className="role-card candidate-card">
            <div className="role-icon">👤</div>
            <h3>Candidate</h3>
            <p>Book or manage your interview slots</p>
            <div className="role-actions">
              <button className="btn btn-primary" onClick={() => navigate('/candidate/login')}>
                Login
              </button>
              <button className="btn btn-outline" onClick={() => navigate('/candidate/register')}>
                Sign Up
              </button>
            </div>
          </div>

          {/* Recruiter Section */}
          <div className="role-card recruiter-card">
            <div className="role-icon">🏢</div>
            <h3>Recruiter</h3>
            <p>Manage availability and view interviews</p>
            <div className="role-actions">
              <button className="btn btn-secondary" onClick={() => navigate('/recruiter/login')}>
                Login
              </button>
              <button className="btn btn-outline-secondary" onClick={() => navigate('/recruiter/register')}>
                Sign Up
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
