const Interview = require('../models/Interview');
const { sendReminderEmail } = require('./emailService');

/**
 * 24-hour reminder checker
 * Har ghante run hoga — agar koi interview kal hai aur reminder nahi gaya, toh bhejo
 */
async function sendPendingReminders() {
  try {
    const now = new Date();

    // Kal ki date DD-MM-YYYY format mein
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const day = String(tomorrow.getDate()).padStart(2, '0');
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const year = tomorrow.getFullYear();
    const tomorrowStr = `${day}-${month}-${year}`;

    // Kal ke confirmed interviews jo reminder nahi gaya
    const interviews = await Interview.find({
      date: tomorrowStr,
      status: { $in: ['confirmed', 'rescheduled'] },
      reminderSent: false,
    });

    console.log(`⏰ Reminder check: ${interviews.length} interview(s) found for ${tomorrowStr}`);

    for (const interview of interviews) {
      try {
        await sendReminderEmail(interview.candidateEmail, interview.recruiterEmail, {
          date: interview.date,
          startTime: interview.startTime,
          endTime: interview.endTime,
          candidateName: interview.candidateName,
        });

        interview.reminderSent = true;
        await interview.save();
        console.log(`✅ Reminder sent for interview: ${interview._id}`);
      } catch (err) {
        console.error(`❌ Reminder failed for ${interview.candidateEmail}:`, err.message);
      }
    }
  } catch (err) {
    console.error('Reminder scheduler error:', err.message);
  }
}

/**
 * Start the reminder scheduler — runs every hour
 */
function startReminderScheduler() {
  console.log('⏰ Reminder scheduler started (runs every hour)');

  // Run immediately on startup
  sendPendingReminders();

  // Then every 60 minutes
  setInterval(sendPendingReminders, 60 * 60 * 1000);
}

module.exports = { startReminderScheduler };
