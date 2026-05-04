const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema({
  date: { type: String, required: true },       // format: DD-MM-YYYY
  start_time: { type: String, required: true }, // format: HH:MM
});

const candidateResponseSchema = new mongoose.Schema(
  {
    email: { type: String, required: true },
    availability: { type: availabilitySchema, required: true },
    accepted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CandidateResponse', candidateResponseSchema);
