import { useEffect, useState } from 'react';
import axios from 'axios';
import '../styles/RecruiterDashboard.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function RecruiterDashboard() {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check if recruiter is logged in
    axios
      .get(`${API_BASE}/auth/me`, { withCredentials: true })
      .then((res) => setUser(res.data))
      .catch(() => {
        // Not logged in — redirect to Google OAuth
        window.location.href = `${API_BASE}/auth/google`;
      });

    // Fetch all candidate responses
    axios
      .get(`${API_BASE}/api/candidates`, { withCredentials: true })
      .then((res) => setCandidates(res.data.data || []))
      .catch((err) => console.error('Failed to fetch candidates:', err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleLogout = () => {
    axios.get(`${API_BASE}/auth/logout`, { withCredentials: true }).then(() => {
      window.location.href = '/';
    });
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>Recruiter Dashboard</h1>
        {user && (
          <div className="user-info">
            <span>👤 {user.name} ({user.email})</span>
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </div>
        )}
      </header>

      <main>
        <h2>Scheduled Interviews</h2>

        {loading ? (
          <p>Loading...</p>
        ) : candidates.length === 0 ? (
          <p className="empty-msg">No interviews scheduled yet.</p>
        ) : (
          <table className="candidates-table">
            <thead>
              <tr>
                <th>Candidate Email</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
                <th>Submitted At</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => (
                <tr key={c._id}>
                  <td>{c.email}</td>
                  <td>{c.availability?.date || '—'}</td>
                  <td>{c.availability?.start_time || '—'}</td>
                  <td>
                    <span className={`badge ${c.accepted ? 'accepted' : 'pending'}`}>
                      {c.accepted ? '✅ Accepted' : '⏳ Pending'}
                    </span>
                  </td>
                  <td>{new Date(c.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </div>
  );
}
