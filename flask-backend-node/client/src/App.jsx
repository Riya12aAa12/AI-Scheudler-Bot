import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import SubmitAvailability from './pages/SubmitAvailability';
import AcceptInvite from './pages/AcceptInvite';
import RecruiterDashboard from './pages/RecruiterDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Candidate: submit availability */}
        <Route path="/" element={<SubmitAvailability />} />

        {/* Candidate: accept invite from email link */}
        <Route path="/accept-invite" element={<AcceptInvite />} />

        {/* Recruiter: dashboard (protected via Google OAuth on backend) */}
        <Route path="/dashboard" element={<RecruiterDashboard />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
