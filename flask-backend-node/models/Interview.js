const mongoose = require('mongoose');

/**
 * Interview — confirmed interview record
 * status: pending | confirmed | cancelled | rescheduled
 */
const interviewSchema = new mongoose.Schema(
  {
    candidateName: { type: String, required: true },
    candidateEmail: { type: String, required: true },
    recruiterEmail: { type: String, required: true },
    slotId: { type: mongoose.Schema.Types.ObjectId, ref: 'Slot', required: true },
    date: { type: String, required: true },       // DD-MM-YYYY
    startTime: { type: String, required: true },  // HH:MM
    endTime: { type: String, required: true },    // HH:MM
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'rescheduled'],
      default: 'pending',
    },
    reminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Interview', interviewSchema);
