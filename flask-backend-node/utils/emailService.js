const nodemailer = require('nodemailer');

// ─── Helpers ─────────────────────────────────────────────────────────────────

function convertToUTC(dateStr, timeStr) {
  try {
    const [day, month, year] = dateStr.split('-').map(Number);
    const [hours, minutes] = timeStr.split(':').map(Number);
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const localMs = Date.UTC(year, month - 1, day, hours, minutes) - istOffsetMs;
    const utcDate = new Date(localMs);
    const pad = (n) => String(n).padStart(2, '0');
    return (
      `${utcDate.getUTCFullYear()}${pad(utcDate.getUTCMonth() + 1)}${pad(utcDate.getUTCDate())}` +
      `T${pad(utcDate.getUTCHours())}${pad(utcDate.getUTCMinutes())}00Z`
    );
  } catch (err) {
    console.error('Time conversion failed:', err.message);
    return null;
  }
}

function calculateEndTime(dateStr, startTimeStr, durationMinutes = 45) {
  try {
    const [day, month, year] = dateStr.split('-').map(Number);
    const [hours, minutes] = startTimeStr.split(':').map(Number);
    const startDate = new Date(year, month - 1, day, hours, minutes);
    startDate.setMinutes(startDate.getMinutes() + durationMinutes);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(startDate.getHours())}:${pad(startDate.getMinutes())}`;
  } catch (err) {
    return 'N/A';
  }
}

function buildICSContent(dateStr, startTimeStr, endTimeStr, summary = 'Interview') {
  const startUTC = convertToUTC(dateStr, startTimeStr);
  const endUTC = convertToUTC(dateStr, endTimeStr);
  return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//AI Scheduler//EN
BEGIN:VEVENT
SUMMARY:${summary}
DTSTART:${startUTC}
DTEND:${endUTC}
LOCATION:Online
DESCRIPTION:Interview scheduled via AI Scheduler Bot.
STATUS:CONFIRMED
BEGIN:VALARM
TRIGGER:-PT15M
DESCRIPTION:Interview reminder
ACTION:DISPLAY
END:VALARM
END:VEVENT
END:VCALENDAR`;
}

function createTransporter() {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.SENDER_EMAIL,
      pass: process.env.SENDER_PASSWORD,
    },
    tls: { rejectUnauthorized: false },
  });
}

async function sendMail(toEmail, subject, htmlBody, icsContent = null) {
  const transporter = createTransporter();

  const mailOptions = {
    from: `"AI Scheduler" <${process.env.SENDER_EMAIL}>`,
    to: toEmail,
    subject,
    html: htmlBody,
  };

  if (icsContent) {
    mailOptions.attachments = [
      {
        filename: 'interview_invite.ics',
        content: icsContent,
        contentType: 'text/calendar',
      },
    ];
  }

  await transporter.sendMail(mailOptions);
  console.log(`✅ Email sent to ${toEmail}: ${subject}`);
}

// ─── Email Templates ──────────────────────────────────────────────────────────

/**
 * Candidate ko booking confirmation email
 */
async function sendCandidateEmail(candidateEmail, availability, candidateName = 'Candidate') {
  const date = availability.date || 'N/A';
  const startTime = availability.start_time || 'N/A';
  const endTime = availability.end_time || calculateEndTime(date, startTime);
  const acceptUrl = `${process.env.FRONTEND_URL || 'http://localhost:5174'}/accept-invite?candidate_email=${encodeURIComponent(candidateEmail)}`;

  const html = `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:30px;border:1px solid #e0e0e0;border-radius:12px;">
      <h2 style="color:#1a1a2e;">✅ Interview Confirmed!</h2>
      <p>Hi <strong>${candidateName}</strong>,</p>
      <p>Your interview has been scheduled. Here are the details:</p>
      <table style="width:100%;margin:16px 0;border-collapse:collapse;">
        <tr><td style="padding:8px;color:#555;">📅 Date</td><td style="padding:8px;font-weight:bold;">${date}</td></tr>
        <tr style="background:#f9f9f9;"><td style="padding:8px;color:#555;">🕐 Time</td><td style="padding:8px;font-weight:bold;">${startTime} – ${endTime}</td></tr>
        <tr><td style="padding:8px;color:#555;">📍 Location</td><td style="padding:8px;font-weight:bold;">Online</td></tr>
      </table>
      <p>Please click below to confirm your attendance:</p>
      <a href="${acceptUrl}" style="display:inline-block;padding:12px 24px;background:#4CAF50;color:white;text-decoration:none;border-radius:8px;font-weight:bold;">
        ✅ Accept Interview
      </a>
      <p style="margin-top:20px;color:#888;font-size:0.85rem;">A calendar invite (.ics) is attached. Add it to your calendar!</p>
    </div>`;

  const ics = buildICSContent(date, startTime, endTime, 'Interview with Recruiter');
  await sendMail(candidateEmail, '✅ Interview Scheduled – AI Scheduler', html, ics);
}

/**
 * Recruiter ko notification email
 */
async function sendRecruiterEmail(recruiterEmail, candidateEmail, availability, candidateName = 'Candidate') {
  const date = availability.date || 'N/A';
  const startTime = availability.start_time || 'N/A';
  const endTime = availability.end_time || calculateEndTime(date, startTime);

  const html = `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:30px;border:1px solid #e0e0e0;border-radius:12px;">
      <h2 style="color:#1a1a2e;">📅 New Interview Scheduled</h2>
      <p>A new interview has been booked with you:</p>
      <table style="width:100%;margin:16px 0;border-collapse:collapse;">
        <tr><td style="padding:8px;color:#555;">👤 Candidate</td><td style="padding:8px;font-weight:bold;">${candidateName} (${candidateEmail})</td></tr>
        <tr style="background:#f9f9f9;"><td style="padding:8px;color:#555;">📅 Date</td><td style="padding:8px;font-weight:bold;">${date}</td></tr>
        <tr><td style="padding:8px;color:#555;">🕐 Time</td><td style="padding:8px;font-weight:bold;">${startTime} – ${endTime}</td></tr>
      </table>
      <p style="color:#888;font-size:0.85rem;">Calendar invite attached below.</p>
    </div>`;

  const ics = buildICSContent(date, startTime, endTime, `Interview with ${candidateName}`);
  await sendMail(recruiterEmail, `📅 New Interview: ${candidateName} – ${date}`, html, ics);
}

/**
 * Candidate accepted invite — recruiter ko notify karo
 */
async function sendCandidateAcceptanceRecruiterEmail(recruiterEmail, candidateEmail, availability, candidateName = 'Candidate') {
  const date = availability.date || 'Unknown';
  const startTime = availability.start_time || 'Unknown';

  const html = `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:30px;border:1px solid #e0e0e0;border-radius:12px;">
      <h2 style="color:#2e7d32;">✅ Candidate Accepted the Interview!</h2>
      <p><strong>${candidateName}</strong> (${candidateEmail}) has accepted the interview invite.</p>
      <p>📅 <strong>${date}</strong> at 🕐 <strong>${startTime}</strong></p>
    </div>`;

  await sendMail(recruiterEmail, `✅ ${candidateName} Accepted Interview – ${date}`, html);
}

/**
 * Cancellation email — dono ko
 */
async function sendCancellationEmail(candidateEmail, recruiterEmail, details) {
  const { date, start_time, candidateName } = details;

  const html = (recipient) => `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:30px;border:1px solid #ffcdd2;border-radius:12px;">
      <h2 style="color:#c62828;">❌ Interview Cancelled</h2>
      <p>The interview scheduled for <strong>${date}</strong> at <strong>${start_time}</strong> has been <strong>cancelled</strong>.</p>
      <p>Candidate: <strong>${candidateName || candidateEmail}</strong></p>
      <p style="color:#888;font-size:0.85rem;">If this was a mistake, please reschedule via the portal.</p>
    </div>`;

  await sendMail(candidateEmail, '❌ Interview Cancelled – AI Scheduler', html('candidate'));
  await sendMail(recruiterEmail, `❌ Interview Cancelled: ${candidateName || candidateEmail}`, html('recruiter'));
}

/**
 * Reschedule email — dono ko
 */
async function sendRescheduleEmail(candidateEmail, recruiterEmail, details) {
  const { oldDate, oldTime, newDate, newTime, candidateName } = details;
  const newEndTime = calculateEndTime(newDate, newTime);

  const html = `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:30px;border:1px solid #fff3e0;border-radius:12px;">
      <h2 style="color:#e65100;">🔄 Interview Rescheduled</h2>
      <p>The interview for <strong>${candidateName || candidateEmail}</strong> has been rescheduled:</p>
      <table style="width:100%;margin:16px 0;border-collapse:collapse;">
        <tr><td style="padding:8px;color:#555;">❌ Old Date/Time</td><td style="padding:8px;text-decoration:line-through;color:#999;">${oldDate} at ${oldTime}</td></tr>
        <tr style="background:#f9f9f9;"><td style="padding:8px;color:#555;">✅ New Date/Time</td><td style="padding:8px;font-weight:bold;color:#2e7d32;">${newDate} at ${newTime}</td></tr>
      </table>
    </div>`;

  const ics = buildICSContent(newDate, newTime, newEndTime, 'Rescheduled Interview');
  await sendMail(candidateEmail, '🔄 Interview Rescheduled – AI Scheduler', html, ics);
  await sendMail(recruiterEmail, `🔄 Interview Rescheduled: ${candidateName || candidateEmail}`, html, ics);
}

/**
 * 24-hour reminder email
 */
async function sendReminderEmail(candidateEmail, recruiterEmail, details) {
  const { date, startTime, endTime, candidateName } = details;

  const candidateHtml = `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:30px;border:1px solid #e3f2fd;border-radius:12px;">
      <h2 style="color:#1565c0;">⏰ Interview Reminder – Tomorrow!</h2>
      <p>Hi <strong>${candidateName}</strong>, your interview is <strong>tomorrow</strong>:</p>
      <p>📅 <strong>${date}</strong> at 🕐 <strong>${startTime} – ${endTime}</strong></p>
      <p>📍 Location: Online</p>
      <p style="color:#888;font-size:0.85rem;">Please be ready 5 minutes early. Good luck! 🍀</p>
    </div>`;

  const recruiterHtml = `
    <div style="font-family:sans-serif;max-width:520px;margin:auto;padding:30px;border:1px solid #e3f2fd;border-radius:12px;">
      <h2 style="color:#1565c0;">⏰ Interview Reminder – Tomorrow!</h2>
      <p>You have an interview with <strong>${candidateName}</strong> tomorrow:</p>
      <p>📅 <strong>${date}</strong> at 🕐 <strong>${startTime} – ${endTime}</strong></p>
    </div>`;

  await sendMail(candidateEmail, '⏰ Interview Tomorrow – AI Scheduler Reminder', candidateHtml);
  await sendMail(recruiterEmail, `⏰ Interview Tomorrow: ${candidateName}`, recruiterHtml);
}

module.exports = {
  sendCandidateEmail,
  sendRecruiterEmail,
  sendCandidateAcceptanceRecruiterEmail,
  sendCancellationEmail,
  sendRescheduleEmail,
  sendReminderEmail,
};
