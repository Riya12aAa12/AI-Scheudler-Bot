const express = require('express');
const passport = require('passport');
const router = express.Router();

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5174';

// Step 1: Redirect to Google OAuth
// GET /auth/google
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email', 'https://www.googleapis.com/auth/calendar'],
    accessType: 'offline',
    prompt: 'consent',
  })
);

// Step 2: Google redirects back here
// GET /auth/google/callback
router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: `${FRONTEND_URL}/login-failed` }),
  (req, res) => {
    // On success, redirect to frontend dashboard
    res.redirect(`${FRONTEND_URL}/dashboard`);
  }
);

// GET /auth/me — returns current logged-in user info
router.get('/me', (req, res) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({
    email: req.user.email,
    name: req.user.name,
    accessToken: req.user.accessToken,
  });
});

// GET /auth/logout
router.get('/logout', (req, res) => {
  req.logout(() => {
    res.json({ message: 'Logged out successfully' });
  });
});

module.exports = router;
