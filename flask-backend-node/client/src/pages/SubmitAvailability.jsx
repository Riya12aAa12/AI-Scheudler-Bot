import { useState } from 'react';
import axios from 'axios';
import '../styles/SubmitAvailability.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function SubmitAvailability() {
  const [form, setForm] = useState({ candidate_email: '', candidate_response: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await axios.post(`${API_BASE}/api/submit`, form);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="submit-container">
      <div className="submit-card">
        <h2>Schedule Your Interview</h2>
        <p className="subtitle">
          Tell us your availability in plain English — e.g.,{' '}
          <em>"I am available on 15th May at 10 AM"</em>
        </p>

        {result ? (
          <div className={`result-box ${result.success ? 'success' : 'warning'}`}>
            <p>{result.message}</p>
            {result.availability && (
              <div className="availability-info">
                <span>📅 Date: {result.availability.date}</span>
                <span>🕐 Time: {result.availability.start_time}</span>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="submit-form">
            <div className="form-group">
              <label htmlFor="candidate_email">Your Email</label>
              <input
                id="candidate_email"
                type="email"
                name="candidate_email"
                placeholder="you@example.com"
                value={form.candidate_email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="candidate_response">Your Availability</label>
              <textarea
                id="candidate_response"
                name="candidate_response"
                placeholder="e.g. I am available on 20th May from 10 AM to 11 AM"
                value={form.candidate_response}
                onChange={handleChange}
                rows={4}
                required
              />
            </div>

            {error && <p className="error-msg">⚠️ {error}</p>}

            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? 'Scheduling...' : 'Submit Availability'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
