import { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AcceptInvite() {
  const [message, setMessage] = useState('Processing your acceptance...');
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const candidateEmail = params.get('candidate_email');

    if (!candidateEmail) {
      setMessage('Invalid link — no candidate email found.');
      setSuccess(false);
      return;
    }

    axios
      .get(`${API_BASE}/api/accept-invite`, { params: { candidate_email: candidateEmail } })
      .then((res) => {
        setMessage(res.data.message);
        setSuccess(res.data.success);
      })
      .catch((err) => {
        setMessage(err.response?.data?.message || 'Something went wrong.');
        setSuccess(false);
      });
  }, []);

  return (
    <div style={{ textAlign: 'center', marginTop: '80px', fontFamily: 'sans-serif' }}>
      <div
        style={{
          display: 'inline-block',
          padding: '40px',
          borderRadius: '12px',
          background: success === null ? '#f5f5f5' : success ? '#e8f5e9' : '#ffebee',
          maxWidth: '480px',
        }}
      >
        <h2>{success === null ? '⏳' : success ? '✅' : '❌'}</h2>
        <p style={{ fontSize: '1.1rem' }}>{message}</p>
      </div>
    </div>
  );
}
