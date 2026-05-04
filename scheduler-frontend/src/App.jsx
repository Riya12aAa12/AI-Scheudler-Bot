import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import UpcomingMeetings from './components/UpcomingMeetings';
import OAuthCallback from './components/OAuthCallback';
import RecruiterDashboard from './components/RecruiterDashboard';

function App() {
  return (
    <Router>
      <Routes>
        {/* Home */}
        <Route path="/" element={<Home />} />

        {/* Candidate routes */}
        <Route path="/candidate/login"    element={<Login role="candidate" />} />
        <Route path="/candidate/register" element={<Register role="candidate" />} />
        <Route path="/candidate"          element={<Login role="candidate" />} /> {/* legacy */}
        <Route path="/register"           element={<Register role="candidate" />} /> {/* legacy */}

        {/* Recruiter routes */}
        <Route path="/recruiter/login"    element={<Login role="recruiter" />} />
        <Route path="/recruiter/register" element={<Register role="recruiter" />} />
        <Route path="/recruiter/dashboard" element={<RecruiterDashboard />} />

        {/* Candidate dashboard */}
        <Route path="/dashboard"          element={<Dashboard />} />
        <Route path="/dashboard/meetings" element={<UpcomingMeetings />} />

        {/* OAuth callback */}
        <Route path="/oauth-callback"     element={<OAuthCallback />} />
      </Routes>
    </Router>
  );
}

export default App;
