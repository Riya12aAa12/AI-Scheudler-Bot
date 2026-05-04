const express = require('express');
const router = express.Router();
const Slot = require('../models/Slot');

/**
 * POST /api/slots
 * Recruiter apne available slots add kare
 * Body: { recruiterEmail, date, startTime, endTime, timezone? }
 */
router.post('/', async (req, res) => {
  const { recruiterEmail, date, startTime, endTime, timezone } = req.body;

  if (!recruiterEmail || !date || !startTime || !endTime) {
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }

  try {
    const slot = await Slot.create({ recruiterEmail, date, startTime, endTime, timezone });
    res.status(201).json({ success: true, data: slot });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/slots/bulk
 * Recruiter multiple slots ek saath add kare
 * Body: { recruiterEmail, slots: [{ date, startTime, endTime }] }
 */
router.post('/bulk', async (req, res) => {
  const { recruiterEmail, slots, timezone } = req.body;

  if (!recruiterEmail || !slots || !Array.isArray(slots)) {
    return res.status(400).json({ success: false, message: 'recruiterEmail and slots array required.' });
  }

  try {
    const docs = slots.map((s) => ({ ...s, recruiterEmail, timezone: timezone || 'Asia/Kolkata' }));
    const created = await Slot.insertMany(docs);
    res.status(201).json({ success: true, count: created.length, data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/slots/available
 * Candidate ke liye available (unbooked) slots
 * Query: ?recruiterEmail=xxx (optional filter)
 */
router.get('/available', async (req, res) => {
  try {
    const filter = { isBooked: false };
    if (req.query.recruiterEmail) filter.recruiterEmail = req.query.recruiterEmail;

    const slots = await Slot.find(filter).sort({ date: 1, startTime: 1 });
    res.json({ success: true, data: slots });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/slots/recruiter?email=xxx
 * Recruiter ke saare slots (booked + available)
 */
router.get('/recruiter', async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ success: false, message: 'email required' });

  try {
    const slots = await Slot.find({ recruiterEmail: email }).sort({ date: 1, startTime: 1 });
    res.json({ success: true, data: slots });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * DELETE /api/slots/:id
 * Recruiter ek slot delete kare (sirf agar booked nahi hai)
 */
router.delete('/:id', async (req, res) => {
  try {
    const slot = await Slot.findById(req.params.id);
    if (!slot) return res.status(404).json({ success: false, message: 'Slot not found.' });
    if (slot.isBooked) return res.status(400).json({ success: false, message: 'Cannot delete a booked slot.' });

    await slot.deleteOne();
    res.json({ success: true, message: 'Slot deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
