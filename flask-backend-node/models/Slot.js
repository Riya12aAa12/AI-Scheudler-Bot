const mongoose = require('mongoose');

/**
 * Slot — recruiter ke available interview slots
 * Jab koi candidate book kare, isBooked = true ho jaata hai
 */
const slotSchema = new mongoose.Schema(
  {
    recruiterEmail: { type: String, required: true },
    date: { type: String, required: true },       // DD-MM-YYYY
    startTime: { type: String, required: true },  // HH:MM
    endTime: { type: String, required: true },    // HH:MM
    isBooked: { type: Boolean, default: false },
    bookedBy: { type: String, default: null },    // candidate email
    timezone: { type: String, default: 'Asia/Kolkata' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Slot', slotSchema);
