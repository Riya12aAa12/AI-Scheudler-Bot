import React, { useEffect, useState } from 'react';
import {
  Typography, List, ListItem, ListItemText, Paper,
  Chip, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, Select, MenuItem, FormControl, InputLabel,
  CircularProgress,
} from '@mui/material';
import axios from 'axios';
import '../style/UpcomingMeetings.css';

const NODE_API = 'http://localhost:5000';

const statusColor = {
  confirmed: 'success',
  rescheduled: 'warning',
  cancelled: 'error',
  pending: 'default',
};

const UpcomingMeetings = () => {
  const [interviews, setInterviews] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Reschedule dialog state
  const [rescheduleDialog, setRescheduleDialog] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState(null);
  const [selectedNewSlot, setSelectedNewSlot] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const candidate = JSON.parse(localStorage.getItem('candidate'));
  const candidateEmail = candidate?.email || '';

  const fetchInterviews = async () => {
    if (!candidateEmail) return;
    setLoading(true);
    try {
      const res = await axios.get(`${NODE_API}/api/interviews/candidate`, {
        params: { email: candidateEmail },
      });
      setInterviews(res.data.data || []);
    } catch (err) {
      setError('Failed to fetch interviews from scheduler.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableSlots = async () => {
    try {
      const res = await axios.get(`${NODE_API}/api/slots/available`);
      setAvailableSlots(res.data.data || []);
    } catch {
      setAvailableSlots([]);
    }
  };

  useEffect(() => {
    fetchInterviews();
    fetchAvailableSlots();
  }, [candidateEmail]);

  const handleCancel = async (interview) => {
    if (!window.confirm(`Cancel interview on ${interview.date} at ${interview.startTime}?`)) return;
    setActionLoading(true);
    try {
      await axios.post(`${NODE_API}/api/interviews/cancel/${interview._id}`);
      setActionMsg('✅ Interview cancelled. Cancellation email sent.');
      fetchInterviews();
    } catch (err) {
      setActionMsg('❌ ' + (err.response?.data?.message || 'Cancel failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRescheduleOpen = (interview) => {
    setSelectedInterview(interview);
    setSelectedNewSlot('');
    setRescheduleDialog(true);
  };

  const handleRescheduleConfirm = async () => {
    if (!selectedNewSlot) return;
    setActionLoading(true);
    try {
      await axios.post(`${NODE_API}/api/interviews/reschedule/${selectedInterview._id}`, {
        newSlotId: selectedNewSlot,
      });
      setActionMsg('🔄 Interview rescheduled! Updated email sent.');
      setRescheduleDialog(false);
      fetchInterviews();
      fetchAvailableSlots();
    } catch (err) {
      setActionMsg('❌ ' + (err.response?.data?.message || 'Reschedule failed.'));
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 60 }}>
      <CircularProgress />
    </div>
  );

  if (error) return <Typography color="error" style={{ padding: 20 }}>{error}</Typography>;

  return (
    <Paper className="upcoming-meetings-container">
      <Typography variant="h5" gutterBottom>📅 My Interviews</Typography>

      {actionMsg && (
        <Typography
          style={{
            padding: '10px 14px',
            marginBottom: 12,
            borderRadius: 8,
            background: actionMsg.startsWith('✅') || actionMsg.startsWith('🔄') ? '#e8f5e9' : '#ffebee',
            color: actionMsg.startsWith('✅') || actionMsg.startsWith('🔄') ? '#2e7d32' : '#c62828',
          }}
        >
          {actionMsg}
        </Typography>
      )}

      {interviews.length === 0 ? (
        <Typography color="textSecondary">
          No interviews scheduled yet. Use the chatbot to book one! 🤖
        </Typography>
      ) : (
        <List className="meeting-list">
          {interviews.map((iv) => (
            <ListItem key={iv._id} className="meeting-item" alignItems="flex-start">
              <ListItemText
                primary={
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong>Interview with {iv.recruiterEmail}</strong>
                    <Chip
                      label={iv.status}
                      color={statusColor[iv.status] || 'default'}
                      size="small"
                    />
                  </span>
                }
                secondary={`📅 ${iv.date}  🕐 ${iv.startTime} – ${iv.endTime}  📍 Online`}
              />
              {iv.status !== 'cancelled' && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 12 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    color="warning"
                    onClick={() => handleRescheduleOpen(iv)}
                    disabled={actionLoading}
                  >
                    Reschedule
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    onClick={() => handleCancel(iv)}
                    disabled={actionLoading}
                  >
                    Cancel
                  </Button>
                </div>
              )}
            </ListItem>
          ))}
        </List>
      )}

      {/* Reschedule Dialog */}
      <Dialog open={rescheduleDialog} onClose={() => setRescheduleDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle>🔄 Reschedule Interview</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="textSecondary" gutterBottom>
            Current: {selectedInterview?.date} at {selectedInterview?.startTime}
          </Typography>
          <FormControl fullWidth style={{ marginTop: 16 }}>
            <InputLabel>Select New Slot</InputLabel>
            <Select
              value={selectedNewSlot}
              label="Select New Slot"
              onChange={(e) => setSelectedNewSlot(e.target.value)}
            >
              {availableSlots.length === 0 ? (
                <MenuItem disabled>No available slots</MenuItem>
              ) : (
                availableSlots.map((slot) => (
                  <MenuItem key={slot._id} value={slot._id}>
                    📅 {slot.date} &nbsp; 🕐 {slot.startTime} – {slot.endTime}
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRescheduleDialog(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleRescheduleConfirm}
            disabled={!selectedNewSlot || actionLoading}
          >
            {actionLoading ? <CircularProgress size={18} /> : 'Confirm Reschedule'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default UpcomingMeetings;
