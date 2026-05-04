const express = require('express');
const router = express.Router();
const Slot = require('../models/Slot');
const Interview = require('../models/Interview');
const {
  sendCandidateEmail,
  sendRecruiterEmail,
  sendCancellationEmail,
  sendRescheduleEmail,
} = require('../utils/emailService');

/**
 * Chatbot state machine — in-memory sessions
 * Production mein Redis ya MongoDB mein store karo
 */
const sessions = {};

function getSession(sessionId) {
  if (!sessions[sessionId]) {
    sessions[sessionId] = { step: 'greet', data: {} };
  }
  return sessions[sessionId];
}

function clearSession(sessionId) {
  sessions[sessionId] = { step: 'greet', data: {} };
}

/**
 * Format slots for display in chatbot
 */
function formatSlots(slots) {
  return slots
    .map((s, i) => `${i + 1}. 📅 ${s.date} at 🕐 ${s.startTime} – ${s.endTime}`)
    .join('\n');
}

/**
 * POST /api/chatbot/message
 * Body: { sessionId, message }
 */
router.post('/message', async (req, res) => {
  const { sessionId, message } = req.body;

  if (!sessionId || !message) {
    return res.status(400).json({ success: false, reply: 'sessionId and message are required.' });
  }

  const session = getSession(sessionId);
  const msg = message.trim().toLowerCase();
  let reply = '';

  try {
    // ── STEP: greet ──────────────────────────────────────────────────────────
    if (session.step === 'greet') {
      reply = `👋 Hello! Welcome to the AI Interview Scheduler.\n\nI'm here to help you schedule, reschedule, or cancel your interview.\n\nWhat's your **full name**?`;
      session.step = 'ask_name';
    }

    // ── STEP: ask_name ───────────────────────────────────────────────────────
    else if (session.step === 'ask_name') {
      session.data.name = message.trim();
      reply = `Nice to meet you, **${session.data.name}**! 😊\n\nPlease enter your **email address**:`;
      session.step = 'ask_email';
    }

    // ── STEP: ask_email ──────────────────────────────────────────────────────
    else if (session.step === 'ask_email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(message.trim())) {
        reply = `⚠️ That doesn't look like a valid email. Please enter a valid email address:`;
      } else {
        session.data.email = message.trim();

        // Check if candidate has existing interviews
        const existing = await Interview.find({
          candidateEmail: session.data.email,
          status: { $in: ['confirmed', 'rescheduled', 'pending'] },
        }).sort({ createdAt: -1 });

        if (existing.length > 0) {
          session.data.existingInterviews = existing;
          const list = existing
            .map((iv, i) => `${i + 1}. 📅 ${iv.date} at ${iv.startTime} (${iv.status})`)
            .join('\n');

          reply = `Welcome back, **${session.data.name}**! 👋\n\nYou have existing interview(s):\n${list}\n\nWhat would you like to do?\n1. Book a new interview\n2. Reschedule an interview\n3. Cancel an interview`;
          session.step = 'returning_user_action';
        } else {
          reply = `Great! Let me show you the available interview slots. One moment... ⏳`;
          session.step = 'show_slots';

          // Immediately show slots
          const slots = await Slot.find({ isBooked: false }).sort({ date: 1, startTime: 1 }).limit(10);

          if (slots.length === 0) {
            reply = `😔 Sorry, there are no available slots right now. Please check back later or contact the recruiter directly.`;
            clearSession(sessionId);
          } else {
            session.data.availableSlots = slots;
            reply = `Here are the available interview slots:\n\n${formatSlots(slots)}\n\nPlease enter the **slot number** you'd like to book:`;
            session.step = 'select_slot';
          }
        }
      }
    }

    // ── STEP: returning_user_action ──────────────────────────────────────────
    else if (session.step === 'returning_user_action') {
      if (msg === '1' || msg.includes('new') || msg.includes('book')) {
        const slots = await Slot.find({ isBooked: false }).sort({ date: 1, startTime: 1 }).limit(10);

        if (slots.length === 0) {
          reply = `😔 No available slots right now. Please check back later.`;
          clearSession(sessionId);
        } else {
          session.data.availableSlots = slots;
          reply = `Available slots:\n\n${formatSlots(slots)}\n\nEnter the **slot number** to book:`;
          session.step = 'select_slot';
        }
      } else if (msg === '2' || msg.includes('reschedule')) {
        const interviews = session.data.existingInterviews;
        const list = interviews
          .map((iv, i) => `${i + 1}. 📅 ${iv.date} at ${iv.startTime}`)
          .join('\n');
        reply = `Which interview do you want to reschedule?\n\n${list}\n\nEnter the number:`;
        session.step = 'select_interview_to_reschedule';
      } else if (msg === '3' || msg.includes('cancel')) {
        const interviews = session.data.existingInterviews;
        const list = interviews
          .map((iv, i) => `${i + 1}. 📅 ${iv.date} at ${iv.startTime}`)
          .join('\n');
        reply = `Which interview do you want to cancel?\n\n${list}\n\nEnter the number:`;
        session.step = 'select_interview_to_cancel';
      } else {
        reply = `Please choose:\n1. Book a new interview\n2. Reschedule an interview\n3. Cancel an interview`;
      }
    }

    // ── STEP: select_slot ────────────────────────────────────────────────────
    else if (session.step === 'select_slot') {
      const choice = parseInt(msg);
      const slots = session.data.availableSlots;

      if (isNaN(choice) || choice < 1 || choice > slots.length) {
        reply = `⚠️ Please enter a valid number between 1 and ${slots.length}.`;
      } else {
        const selected = slots[choice - 1];
        session.data.selectedSlot = selected;
        reply = `You selected:\n📅 **${selected.date}** at 🕐 **${selected.startTime} – ${selected.endTime}**\n\nConfirm booking? (yes / no)`;
        session.step = 'confirm_booking';
      }
    }

    // ── STEP: confirm_booking ────────────────────────────────────────────────
    else if (session.step === 'confirm_booking') {
      if (msg === 'yes' || msg === 'y' || msg === 'confirm') {
        const slot = session.data.selectedSlot;

        // Re-check slot availability (race condition se bachao)
        const freshSlot = await Slot.findById(slot._id);
        if (!freshSlot || freshSlot.isBooked) {
          reply = `😔 Sorry, this slot was just booked by someone else. Let me show you other available slots.`;
          const slots = await Slot.find({ isBooked: false }).sort({ date: 1, startTime: 1 }).limit(10);
          session.data.availableSlots = slots;
          reply += `\n\n${formatSlots(slots)}\n\nEnter a slot number:`;
          session.step = 'select_slot';
        } else {
          // Book the slot
          const interview = await Interview.create({
            candidateName: session.data.name,
            candidateEmail: session.data.email,
            recruiterEmail: freshSlot.recruiterEmail,
            slotId: freshSlot._id,
            date: freshSlot.date,
            startTime: freshSlot.startTime,
            endTime: freshSlot.endTime,
            status: 'confirmed',
          });

          freshSlot.isBooked = true;
          freshSlot.bookedBy = session.data.email;
          await freshSlot.save();

          // Send emails
          const availability = {
            date: freshSlot.date,
            start_time: freshSlot.startTime,
            end_time: freshSlot.endTime,
          };

          try {
            await sendCandidateEmail(session.data.email, availability, session.data.name);
            await sendRecruiterEmail(freshSlot.recruiterEmail, session.data.email, availability, session.data.name);
          } catch (emailErr) {
            console.error('Email error during booking:', emailErr.message);
          }

          session.data.bookedInterview = interview;
          reply = `🎉 **Interview Booked Successfully!**\n\n📅 Date: ${freshSlot.date}\n🕐 Time: ${freshSlot.startTime} – ${freshSlot.endTime}\n📍 Location: Online\n\n📧 A confirmation email with calendar invite has been sent to **${session.data.email}**.\n\nIs there anything else I can help you with? (reschedule / cancel / no)`;
          session.step = 'post_booking';
        }
      } else if (msg === 'no' || msg === 'n') {
        const slots = await Slot.find({ isBooked: false }).sort({ date: 1, startTime: 1 }).limit(10);
        session.data.availableSlots = slots;
        reply = `No problem! Here are the slots again:\n\n${formatSlots(slots)}\n\nEnter a slot number:`;
        session.step = 'select_slot';
      } else {
        reply = `Please reply with **yes** to confirm or **no** to go back.`;
      }
    }

    // ── STEP: post_booking ───────────────────────────────────────────────────
    else if (session.step === 'post_booking') {
      if (msg.includes('reschedule')) {
        const interviews = await Interview.find({
          candidateEmail: session.data.email,
          status: { $in: ['confirmed', 'rescheduled'] },
        });
        session.data.existingInterviews = interviews;
        const list = interviews.map((iv, i) => `${i + 1}. 📅 ${iv.date} at ${iv.startTime}`).join('\n');
        reply = `Which interview to reschedule?\n\n${list}\n\nEnter number:`;
        session.step = 'select_interview_to_reschedule';
      } else if (msg.includes('cancel')) {
        const interviews = await Interview.find({
          candidateEmail: session.data.email,
          status: { $in: ['confirmed', 'rescheduled'] },
        });
        session.data.existingInterviews = interviews;
        const list = interviews.map((iv, i) => `${i + 1}. 📅 ${iv.date} at ${iv.startTime}`).join('\n');
        reply = `Which interview to cancel?\n\n${list}\n\nEnter number:`;
        session.step = 'select_interview_to_cancel';
      } else {
        reply = `✅ All done! Good luck with your interview, **${session.data.name}**! 🍀\n\nFeel free to come back if you need to reschedule or cancel.`;
        clearSession(sessionId);
      }
    }

    // ── STEP: select_interview_to_reschedule ─────────────────────────────────
    else if (session.step === 'select_interview_to_reschedule') {
      const choice = parseInt(msg);
      const interviews = session.data.existingInterviews;

      if (isNaN(choice) || choice < 1 || choice > interviews.length) {
        reply = `⚠️ Please enter a valid number between 1 and ${interviews.length}.`;
      } else {
        session.data.interviewToReschedule = interviews[choice - 1];
        const slots = await Slot.find({ isBooked: false }).sort({ date: 1, startTime: 1 }).limit(10);

        if (slots.length === 0) {
          reply = `😔 No available slots for rescheduling right now.`;
          clearSession(sessionId);
        } else {
          session.data.availableSlots = slots;
          reply = `Available slots for rescheduling:\n\n${formatSlots(slots)}\n\nEnter the new slot number:`;
          session.step = 'confirm_reschedule';
        }
      }
    }

    // ── STEP: confirm_reschedule ─────────────────────────────────────────────
    else if (session.step === 'confirm_reschedule') {
      const choice = parseInt(msg);
      const slots = session.data.availableSlots;

      if (isNaN(choice) || choice < 1 || choice > slots.length) {
        reply = `⚠️ Please enter a valid number between 1 and ${slots.length}.`;
      } else {
        const newSlot = slots[choice - 1];
        const interview = session.data.interviewToReschedule;

        // Free old slot
        await Slot.findByIdAndUpdate(interview.slotId, { isBooked: false, bookedBy: null });

        // Book new slot
        await Slot.findByIdAndUpdate(newSlot._id, { isBooked: true, bookedBy: session.data.email });

        const oldDate = interview.date;
        const oldTime = interview.startTime;

        await Interview.findByIdAndUpdate(interview._id, {
          slotId: newSlot._id,
          date: newSlot.date,
          startTime: newSlot.startTime,
          endTime: newSlot.endTime,
          status: 'rescheduled',
        });

        try {
          await sendRescheduleEmail(session.data.email, interview.recruiterEmail, {
            oldDate,
            oldTime,
            newDate: newSlot.date,
            newTime: newSlot.startTime,
            candidateName: session.data.name,
          });
        } catch (emailErr) {
          console.error('Reschedule email error:', emailErr.message);
        }

        reply = `🔄 **Interview Rescheduled!**\n\n❌ Old: ${oldDate} at ${oldTime}\n✅ New: ${newSlot.date} at ${newSlot.startTime}\n\n📧 Updated confirmation sent to your email.\n\nAnything else? (no to exit)`;
        session.step = 'post_booking';
      }
    }

    // ── STEP: select_interview_to_cancel ─────────────────────────────────────
    else if (session.step === 'select_interview_to_cancel') {
      const choice = parseInt(msg);
      const interviews = session.data.existingInterviews;

      if (isNaN(choice) || choice < 1 || choice > interviews.length) {
        reply = `⚠️ Please enter a valid number between 1 and ${interviews.length}.`;
      } else {
        session.data.interviewToCancel = interviews[choice - 1];
        const iv = interviews[choice - 1];
        reply = `Are you sure you want to cancel the interview on **${iv.date}** at **${iv.startTime}**?\n\nType **yes** to confirm or **no** to go back.`;
        session.step = 'confirm_cancel';
      }
    }

    // ── STEP: confirm_cancel ─────────────────────────────────────────────────
    else if (session.step === 'confirm_cancel') {
      if (msg === 'yes' || msg === 'y') {
        const interview = session.data.interviewToCancel;

        await Slot.findByIdAndUpdate(interview.slotId, { isBooked: false, bookedBy: null });
        await Interview.findByIdAndUpdate(interview._id, { status: 'cancelled' });

        try {
          await sendCancellationEmail(session.data.email, interview.recruiterEmail, {
            date: interview.date,
            start_time: interview.startTime,
            candidateName: session.data.name,
          });
        } catch (emailErr) {
          console.error('Cancellation email error:', emailErr.message);
        }

        reply = `✅ Interview on **${interview.date}** at **${interview.startTime}** has been cancelled.\n\n📧 Cancellation email sent.\n\nAnything else? (no to exit)`;
        session.step = 'post_booking';
      } else {
        reply = `Cancellation aborted. Is there anything else I can help you with? (no to exit)`;
        session.step = 'post_booking';
      }
    }

    // ── Fallback ─────────────────────────────────────────────────────────────
    else {
      clearSession(sessionId);
      reply = `👋 Hello! I'm the AI Interview Scheduler. What's your **full name**?`;
      session.step = 'ask_name';
    }

  } catch (err) {
    console.error('Chatbot error:', err.message);
    reply = `⚠️ Something went wrong. Please try again.`;
  }

  res.json({ success: true, reply, step: session.step });
});

/**
 * POST /api/chatbot/reset
 * Session reset karo
 */
router.post('/reset', (req, res) => {
  const { sessionId } = req.body;
  if (sessionId) clearSession(sessionId);
  res.json({ success: true, message: 'Session reset.' });
});

module.exports = router;
