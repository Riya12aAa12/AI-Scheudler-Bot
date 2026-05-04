import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../style/RecruiterDashboard.css';

const NODE_API = 'http://localhost:5000';

const statusColor = {
  confirmed: '#e8f5e9',
  rescheduled: '#fff3e0',
  cancelled: '#ffebee',
  pending: '#f5f5f5',
};

const statusText = {
  confirmed: '#2e7d32',
  rescheduled: '#e65100',
  cancelled: '#c62828',
  pending: '#555',
};

const RecruiterDashboard = () => {
  const navigate = useNavigate();
  const recruiter = JSON.parse(localStorage.getItem('recruiter'));

  const [interviews, setInterviews] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('interviews');

  // Add slot form
  const [slotForm, setSlotForm] = useState({ date: '', startTime: '', endTime: '' });
  const [slotMsg, setSlotMsg] = useState('');
  const [slotLoading, setSlotLoading] = useState(false);

  useEffect(() => {
    if (!recruiter) {
      navigate('/recruiter/login');
      return;
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ivRes, slotRes] = await Promise.all([
        axios.get(`${NODE_API}/api/interviews/recruiter`, {
          params: { email: recruiter.email },
        }),
        axios.get(`${NODE_API}/api/slots/recruiter`, {
          params: { email: recruiter.email },
        }),
      ]);
      setInterviews(ivRes.data.data || []);
      setSlots(slotRes.data.data || []);
    } catch (err) {
      console.error('Fetch error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddSlot = async (e) => {
    e.preventDefault();
    setSlotMsg('');
    setSlotLoading(true);

    // Convert date from YYYY-MM-DD to DD-MM-YYYY
    const [y, m, d] = slotForm.date.split('-');
    const formattedDate = `${d}-${m}-${y}`;

    try {
      await axios.post(`${NODE_API}/api/slots`, {
        recruiterEmail: recruiter.email,
        date: formattedDate,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
      });
      setSlotMsg('✅ Slot added successfully!');
      setSlotForm({ date: '', startTime: '', endTime: '' });
      fetchData();
    } catch (err) {
      setSlotMsg('❌ ' + (err.response?.data?.message || 'Failed to add slot.'));
    } finally {
      setSlotLoading(false);
    }
  };

  const handleDeleteSlot = async (slotId) => {
    if (!window.confirm('Delete this slot?')) return;
    try {
      await axios.delete(`${NODE_API}/api/slots/${slotId}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Cannot delete booked slot.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('recruiter');
    navigate('/');
  };

  const stats = {
    total: interviews.length,
    confirmed: interviews.filter((i) => i.status === 'confirmed').length,
    pending: interviews.filter((i) => i.status === 'pending').length,
    cancelled: interviews.filter((i) => i.status === 'cancelled').length,
    availableSlots: slots.filter((s) => !s.isBooked).length,
  };

  return (
    <div className="rd-wrapper">
      {/* Sidebar */}
      <aside className="rd-sidebar">
        <div className="rd-sidebar-logo">🗓️</div>
        <div className="rd-sidebar-name">{recruiter?.name || 'Recruiter'}</div>
        <div className="rd-sidebar-email">{recruiter?.email}</div>

        <nav className="rd-nav">
          <button
            className={`rd-nav-item ${activeTab === 'interviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('interviews')}
          >
            📋 Interviews
          </button>
          <button
            className={`rd-nav-item ${activeTab === 'slots' ? 'active' : ''}`}
            onClick={() => setActiveTab('slots')}
          >
            🕐 My Slots
          </button>
          <button
            className={`rd-nav-item ${activeTab === 'add-slot' ? 'active' : ''}`}
            onClick={() => setActiveTab('add-slot')}
          >
            ➕ Add Slot
          </button>
        </nav>

        <button className="rd-logout" onClick={handleLogout}>
          🚪 Logout
        </button>
      </aside>

      {/* Main content */}
      <main className="rd-main">
        {/* Stats row */}
        <div className="rd-stats">
          <div className="stat-card">
            <div className="stat-num">{stats.total}</div>
            <div className="stat-label">Total Interviews</div>
          </div>
          <div className="stat-card confirmed">
            <div className="stat-num">{stats.confirmed}</div>
            <div className="stat-label">Confirmed</div>
          </div>
          <div className="stat-card pending">
            <div className="stat-num">{stats.pending}</div>
            <div className="stat-label">Pending</div>
          </div>
          <div className="stat-card slots">
            <div className="stat-num">{stats.availableSlots}</div>
            <div className="stat-label">Open Slots</div>
          </div>
        </div>

        {/* ── Tab: Interviews ── */}
        {activeTab === 'interviews' && (
          <section className="rd-section">
            <h2>📋 All Interviews</h2>
            {loading ? (
              <p>Loading...</p>
            ) : interviews.length === 0 ? (
              <p className="empty-msg">No interviews yet.</p>
            ) : (
              <div className="rd-table-wrapper">
                <table className="rd-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Email</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {interviews.map((iv) => (
                      <tr key={iv._id}>
                        <td>{iv.candidateName}</td>
                        <td>{iv.candidateEmail}</td>
                        <td>{iv.date}</td>
                        <td>{iv.startTime} – {iv.endTime}</td>
                        <td>
                          <span
                            className="status-badge"
                            style={{
                              background: statusColor[iv.status],
                              color: statusText[iv.status],
                            }}
                          >
                            {iv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ── Tab: My Slots ── */}
        {activeTab === 'slots' && (
          <section className="rd-section">
            <h2>🕐 My Availability Slots</h2>
            {loading ? (
              <p>Loading...</p>
            ) : slots.length === 0 ? (
              <p className="empty-msg">No slots added yet. Go to "Add Slot" to create some.</p>
            ) : (
              <div className="rd-table-wrapper">
                <table className="rd-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Start</th>
                      <th>End</th>
                      <th>Status</th>
                      <th>Booked By</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slots.map((slot) => (
                      <tr key={slot._id}>
                        <td>{slot.date}</td>
                        <td>{slot.startTime}</td>
                        <td>{slot.endTime}</td>
                        <td>
                          <span
                            className="status-badge"
                            style={{
                              background: slot.isBooked ? '#ffebee' : '#e8f5e9',
                              color: slot.isBooked ? '#c62828' : '#2e7d32',
                            }}
                          >
                            {slot.isBooked ? 'Booked' : 'Available'}
                          </span>
                        </td>
                        <td>{slot.bookedBy || '—'}</td>
                        <td>
                          {!slot.isBooked && (
                            <button
                              className="btn-delete"
                              onClick={() => handleDeleteSlot(slot._id)}
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ── Tab: Add Slot ── */}
        {activeTab === 'add-slot' && (
          <section className="rd-section">
            <h2>➕ Add Availability Slot</h2>
            <p className="section-desc">
              Add time slots when you're available for interviews. Candidates will see these and book accordingly.
            </p>

            {slotMsg && (
              <div
                className="slot-msg"
                style={{
                  background: slotMsg.startsWith('✅') ? '#e8f5e9' : '#ffebee',
                  color: slotMsg.startsWith('✅') ? '#2e7d32' : '#c62828',
                }}
              >
                {slotMsg}
              </div>
            )}

            <form onSubmit={handleAddSlot} className="slot-form">
              <div className="slot-form-row">
                <div className="form-group">
                  <label>Date</label>
                  <input
                    type="date"
                    value={slotForm.date}
                    onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Start Time</label>
                  <input
                    type="time"
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>End Time</label>
                  <input
                    type="time"
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn-add-slot" disabled={slotLoading}>
                {slotLoading ? 'Adding...' : '➕ Add Slot'}
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
};

export default RecruiterDashboard;
