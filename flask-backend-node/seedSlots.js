/**
 * Run this once to add sample recruiter slots to MongoDB:
 *   node seedSlots.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Slot = require('./models/Slot');

const RECRUITER_EMAIL = 'shreyapunati2004@gmail.com';

// Generate slots for next 7 days
function generateSlots() {
  const slots = [];
  const today = new Date();

  for (let d = 1; d <= 7; d++) {
    const date = new Date(today);
    date.setDate(today.getDate() + d);

    // Skip weekends
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const dateStr = `${day}-${month}-${year}`;

    // 3 slots per day: 10:00, 14:00, 16:00
    const times = [
      { start: '10:00', end: '10:45' },
      { start: '14:00', end: '14:45' },
      { start: '16:00', end: '16:45' },
    ];

    times.forEach(({ start, end }) => {
      slots.push({
        recruiterEmail: RECRUITER_EMAIL,
        date: dateStr,
        startTime: start,
        endTime: end,
        isBooked: false,
        timezone: 'Asia/Kolkata',
      });
    });
  }

  return slots;
}

mongoose
  .connect(process.env.MONGO_URI || 'mongodb://localhost:27017/scheduling_bot')
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    const slots = generateSlots();
    await Slot.insertMany(slots);
    console.log(`✅ Inserted ${slots.length} slots for ${RECRUITER_EMAIL}`);
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Error:', err.message);
    process.exit(1);
  });
