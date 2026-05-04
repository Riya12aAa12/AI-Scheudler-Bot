const express = require('express');
const router = express.Router();
const CandidateResponse = require('../models/CandidateResponse');
const { extractAvailability } = require('../utils/parseAvailability');
const {
  sendCandidateEmail,
  sendRecruiterEmail,
  sendCandidateAcceptanceRecruiterEmail,
} = require('../utils/emailService');

// Recruiter emails list (same as Python version)
const RECRUITER_EMAILS = [
  'shreyapunati2004@gmail.com',
  'recruiter2@gmail.com',
  'recruiter3@gmail.com',
];

/**
 * POST /api/submit
 * Candidate submits their availability in natural language.
 * Body: { candidate_email, candidate_response }
 */
router.post('/submit', async (req, res) => {
  const { candidate_email, candidate_response } = req.body;

  if (!candidate_email || !candidate_response) {
    return res.status(400).json({ success: false, message: 'Email and response are required.' });
  }

  // Parse natural language to extract date & time
  const availability = extractAvailability(candidate_response);

  if (!availability) {
    return res.status(422).json({
      success: false,
      message: 'Unable to extract availability from your response. Please mention a date and time clearly (e.g., "I am available on 10th May at 10 AM").',
    });
  }

  try {
    // Save to MongoDB
    await CandidateResponse.create({ email: candidate_email, availability });
    console.log(`✅ Stored availability for ${candidate_email}:`, availability);
  } catch (err) {
    console.error('MongoDB save error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to save data.' });
  }

  const availableRecruiter = RECRUITER_EMAILS[0];

  if (!availableRecruiter) {
    return res.json({
      success: false,
      message: 'No recruiters are available for the given slot. Please select another one.',
    });
  }

  try {
    await sendCandidateEmail(candidate_email, availability);
    await sendRecruiterEmail(availableRecruiter, candidate_email, availability);
  } catch (err) {
    console.error('❌ Email sending error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Interview saved but email failed to send.',
      error: err.message, // shows exact error in response
    });
  }

  return res.json({
    success: true,
    message: 'Interview Scheduled! Please check your Gmail for further details.',
    availability,
  });
});

/**
 * GET /api/accept-invite?candidate_email=xxx
 * Candidate clicks "Accept Interview" link from email.
 */
router.get('/accept-invite', async (req, res) => {
  const { candidate_email } = req.query;

  if (!candidate_email) {
    return res.status(400).json({ success: false, message: 'No candidate email provided.' });
  }

  // Find candidate's stored availability
  const candidateData = await CandidateResponse.findOne({ email: candidate_email }).sort({ createdAt: -1 });

  if (!candidateData || !candidateData.availability) {
    return res.status(404).json({ success: false, message: 'No interview schedule found for this candidate.' });
  }

  const availability = candidateData.availability;
  const recruiterEmail = RECRUITER_EMAILS[0];

  try {
    await sendCandidateAcceptanceRecruiterEmail(recruiterEmail, candidate_email, availability);

    // Mark as accepted
    candidateData.accepted = true;
    await candidateData.save();
  } catch (err) {
    console.error('Acceptance email error:', err.message);
    return res.status(500).json({ success: false, message: 'Failed to notify recruiter.' });
  }

  return res.json({
    success: true,
    message: 'Thank you for accepting the interview invite! The recruiter has been notified.',
  });
});

/**
 * GET /api/candidates
 * Returns all candidate responses (for recruiter dashboard).
 */
router.get('/candidates', async (req, res) => {
  try {
    const candidates = await CandidateResponse.find().sort({ createdAt: -1 });
    res.json({ success: true, data: candidates });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch candidates.' });
  }
});

module.exports = router;
