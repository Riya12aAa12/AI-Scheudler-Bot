import React, { useState, useEffect, useRef } from 'react';
import { TextField, Button, Paper, Typography, CircularProgress, IconButton } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import SendIcon from '@mui/icons-material/Send';
import '../style/Chatbot.css';

const API_BASE = 'http://localhost:5000';

// Generate a unique session ID per browser tab
function getSessionId() {
  let id = sessionStorage.getItem('chatbot_session_id');
  if (!id) {
    id = 'sess_' + Math.random().toString(36).substr(2, 12) + '_' + Date.now();
    sessionStorage.setItem('chatbot_session_id', id);
  }
  return id;
}

// Parse **bold** markdown in bot messages
function parseBold(text) {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{part}</strong> : part
  );
}

const Chatbot = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const sessionId = useRef(getSessionId());
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Start conversation on mount
  useEffect(() => {
    startConversation();
  }, []);

  const startConversation = async () => {
    setMessages([]);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/chatbot/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionId.current, message: 'start' }),
      });
      const data = await res.json();
      setMessages([{ from: 'bot', text: data.reply }]);
    } catch {
      setMessages([{ from: 'bot', text: '⚠️ Could not connect to the server. Please try again.' }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleReset = async () => {
    // Reset session on backend
    await fetch(`${API_BASE}/api/chatbot/reset`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: sessionId.current }),
    }).catch(() => {});
    startConversation();
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { from: 'user', text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/chatbot/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionId.current, message: text }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { from: 'bot', text: data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { from: 'bot', text: '⚠️ Server error. Please try again.' },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Paper className="chatbot-container" elevation={0}>
      {/* Header */}
      <div className="chatbot-header">
        <div className="chatbot-header-info">
          <div className="chatbot-avatar">🤖</div>
          <div>
            <Typography variant="subtitle1" className="chatbot-title">
              AI Interview Scheduler
            </Typography>
            <Typography variant="caption" className="chatbot-subtitle">
              Book, reschedule, or cancel interviews
            </Typography>
          </div>
        </div>
        <IconButton size="small" onClick={handleReset} title="Restart conversation">
          <RefreshIcon fontSize="small" />
        </IconButton>
      </div>

      {/* Messages */}
      <div className="chatbot-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-bubble-wrapper ${msg.from}`}>
            {msg.from === 'bot' && <div className="bot-icon">🤖</div>}
            <div className={`chat-bubble ${msg.from}`}>
              {msg.text.split('\n').map((line, j) => (
                <span key={j}>
                  {parseBold(line)}
                  {j < msg.text.split('\n').length - 1 && <br />}
                </span>
              ))}
            </div>
          </div>
        ))}

        {loading && (
          <div className="chat-bubble-wrapper bot">
            <div className="bot-icon">🤖</div>
            <div className="chat-bubble bot typing">
              <span className="dot" /><span className="dot" /><span className="dot" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="chatbot-input-container">
        <TextField
          inputRef={inputRef}
          fullWidth
          size="small"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          disabled={loading}
          variant="outlined"
          className="chatbot-input"
        />
        <Button
          variant="contained"
          color="primary"
          onClick={handleSend}
          disabled={loading || !input.trim()}
          className="send-button"
          endIcon={loading ? <CircularProgress size={16} color="inherit" /> : <SendIcon />}
        >
          Send
        </Button>
      </div>
    </Paper>
  );
};

export default Chatbot;
