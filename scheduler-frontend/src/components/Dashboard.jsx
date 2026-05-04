import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Button, Paper, Fab, Tooltip } from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import Chatbot from './Chatbot';
import '../style/Dashboard.css';

const Dashboard = () => {
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const navigate = useNavigate();

  const candidate = JSON.parse(localStorage.getItem('candidate'));

  const handleLogout = () => {
    localStorage.removeItem('candidate');
    navigate('/');
  };

  return (
    <div>
      {/* AppBar */}
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" style={{ flexGrow: 1 }}>
            AI Interview Scheduler
          </Typography>
          <Button color="inherit" onClick={() => navigate('/dashboard/meetings')}>
            My Interviews
          </Button>
          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      {/* Welcome section */}
      <div className="dashboard-welcome">
        <Typography variant="h5">
          Welcome{candidate?.name ? `, ${candidate.name}` : ''}! 👋
        </Typography>
        <Typography variant="body1" color="textSecondary" style={{ marginTop: 8 }}>
          Use the chatbot to schedule, reschedule, or cancel your interview.
        </Typography>
      </div>

      {/* Floating chatbot button */}
      <Tooltip title={chatbotOpen ? 'Close Chatbot' : 'Open Interview Scheduler'} placement="left">
        <Fab
          color="primary"
          onClick={() => setChatbotOpen(!chatbotOpen)}
          className="chatbot-fab"
        >
          {chatbotOpen ? <CloseIcon /> : <ChatIcon />}
        </Fab>
      </Tooltip>

      {/* Chatbot panel — slides in from bottom-right */}
      {chatbotOpen && (
        <div className="chatbot-panel">
          <Chatbot />
        </div>
      )}
    </div>
  );
};

export default Dashboard;