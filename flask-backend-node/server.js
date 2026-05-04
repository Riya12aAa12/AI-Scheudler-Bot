require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const passport = require('passport');
const mongoose = require('mongoose');

require('./config/passport');
const { startReminderScheduler } = require('./utils/reminderScheduler');

const authRoutes = require('./routes/authRoutes');       // Google OAuth
const userRoutes = require('./routes/userRoutes');       // email/password auth
const scheduleRoutes = require('./routes/scheduleRoutes');
const slotRoutes = require('./routes/slotRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ───────────────────────────────────────────────────────────────

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'fallback_secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 },
  })
);

app.use(passport.initialize());
app.use(passport.session());

// ─── Routes ──────────────────────────────────────────────────────────────────

app.use('/auth', authRoutes);           // Google OAuth
app.use('/api/auth', userRoutes);       // email/password register/login
app.use('/api', scheduleRoutes);          // legacy submit/accept-invite
app.use('/api/slots', slotRoutes);        // recruiter slot management
app.use('/api/interviews', interviewRoutes); // book/cancel/reschedule
app.use('/api/chatbot', chatbotRoutes);   // chatbot conversation

app.get('/', (req, res) => {
  res.json({ message: '🚀 AI Scheduler Node.js Backend is running' });
});

// ─── MongoDB + Start ──────────────────────────────────────────────────────────

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/scheduling_bot')
  .then(() => {
    console.log('✅ Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
      startReminderScheduler();
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
