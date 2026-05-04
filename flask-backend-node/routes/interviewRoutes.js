const express = require('express');
const router = express.Router();
const Interview = require('../models/Interview');
const Slot = require('../models/Slot');
const {
  sendCandidateEmail,
  sendRecruiterEmail,
  sendCancellationEmail,
  sendRescheduleEmail,
} = require('../utils/emailService');

/**
 * POST /api/interviews/book
 * Candidate ek slot book kare
 * Body: { candidateName, candidateEmail, slotId }
 */
router.post('/book', async (req, res) => {
  const { candidateName, candidateEmail, slotId } = req.body;

  if (!candidateName || !candidateEmail || !slotId) {
    return res.status(400).json({ success: false, message: 'candidateName, candidateEmail, slotId required.' });
  }

  try {
    // Check slot exists and is available
    const slot = await Slot.findById(slotId);
    if (!slot) return res.status(404).json({ success: false, message: 'Slot not found.' });
    if (slot.isBooked) return res.status(409).json({ success: false, message: 'This slot is already booked. Please choose another.' });

    // Create interview record
    const interview = await Interview.create({
      candidateName,
      candidateEmail,
      recruiterEmail: slot.recruiterEmail,
      slotId: slot._id,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      status: 'confirmed',
    });

    // Mark slot as booked
    slot.isBooked = true;
    slot.bookedBy = candidateEmail;
    await slot.save();

    // Send emails
    const availability = { date: slot.date, start_time: slot.startTime, end_time: slot.endTime };
    await sendCandidateEmail(candidateEmail, availability, candidateName);
    await sendRecruiterEmail(slot.recruiterEmail, candidateEmail, availability, candidateName);

    res.status(201).json({
      success: true,
      message: 'Interview booked successfully! Check your email for confirmation.',
      data: interview,
    });
  } catch (err) {
    console.error('Booking error:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/interviews/cancel/:id
 * Candidate ya recruiter interview cancel kare
 */
router.post('/cancel/:id', async (req, res) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found.' });
    if (interview.status === 'cancelled') return res.status(400).json({ success: false, message: 'Already cancelled.' });

    // Free up the slot
    await Slot.findByIdAndUpdate(interview.slotId, { isBooked: false, bookedBy: null });

    interview.status = 'cancelled';
    await interview.save();

    // Send cancellation emails
    await sendCancellationEmail(interview.candidateEmail, interview.recruiterEmail, {
      date: interview.date,
      start_time: interview.startTime,
      candidateName: interview.candidateName,
    });

    res.json({ success: true, message: 'Interview cancelled successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/interviews/reschedule/:id
 * Candidate interview reschedule kare — naya slotId dena hoga
 * Body: { newSlotId }
 */
router.post('/reschedule/:id', async (req, res) => {
  const { newSlotId } = req.body;
  if (!newSlotId) return res.status(400).json({ success: false, message: 'newSlotId required.' });

  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ success: false, message: 'Interview not found.' });
    if (interview.status === 'cancelled') return res.status(400).json({ success: false, message: 'Cannot reschedule a cancelled interview.' });

    const newSlot = await Slot.findById(newSlotId);
    if (!newSlot) return res.status(404).json({ success: false, message: 'New slot not found.' });
    if (newSlot.isBooked) return res.status(409).json({ success: false, message: 'New slot is already booked.' });

    // Free old slot
    await Slot.findByIdAndUpdate(interview.slotId, { isBooked: false, bookedBy: null });

    // Book new slot
    newSlot.isBooked = true;
    newSlot.bookedBy = interview.candidateEmail;
    await newSlot.save();

    const oldDate = interview.date;
    const oldTime = interview.startTime;

    // Update interview
    interview.slotId = newSlot._id;
    interview.date = newSlot.date;
    interview.startTime = newSlot.startTime;
    interview.endTime = newSlot.endTime;
    interview.status = 'rescheduled';
    await interview.save();

    // Send reschedule emails
    await sendRescheduleEmail(interview.candidateEmail, interview.recruiterEmail, {
      oldDate,
      oldTime,
      newDate: newSlot.date,
      newTime: newSlot.startTime,
      candidateName: interview.candidateName,
    });

    res.json({
      success: true,
      message: 'Interview rescheduled successfully!',
      data: interview,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/interviews/candidate?email=xxx
 * Candidate ke saare interviews
 */
router.get('/candidate', async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ success: false, message: 'email required' });

  try {
    const interviews = await Interview.find({ candidateEmail: email }).sort({ createdAt: -1 });
    res.json({ success: true, data: interviews });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/interviews/recruiter?email=xxx
 * Recruiter ke saare interviews
 */
router.get('/recruiter', async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ success: false, message: 'email required' });

  try {
    const interviews = await Interview.find({ recruiterEmail: email }).sort({ createdAt: -1 });
    res.json({ success: true, data: interviews });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/interviews — all interviews (admin/recruiter dashboard)
 */
router.get('/', async (req, res) => {
  try {
    const interviews = await Interview.find().sort({ createdAt: -1 });
    res.json({ success: true, data: interviews });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
