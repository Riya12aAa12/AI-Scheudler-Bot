const chrono = require('chrono-node');

/**
 * Extracts date and start time from a natural language string.
 * Equivalent to Python's extract_availability() using spaCy + dateparser.
 *
 * @param {string} text - Candidate's natural language response
 * @returns {{ date: string, start_time: string } | null}
 */
function extractAvailability(text) {
  try {
    // chrono-node parses natural language dates/times
    const results = chrono.parse(text, new Date(), { forwardDate: true });

    if (!results || results.length === 0) {
      return null;
    }

    const parsed = results[0];
    const startDate = parsed.start.date();

    // Format date as DD-MM-YYYY (same as Python version)
    const day = String(startDate.getDate()).padStart(2, '0');
    const month = String(startDate.getMonth() + 1).padStart(2, '0');
    const year = startDate.getFullYear();
    const formattedDate = `${day}-${month}-${year}`;

    // Format time as HH:MM
    const hours = String(startDate.getHours()).padStart(2, '0');
    const minutes = String(startDate.getMinutes()).padStart(2, '0');
    const formattedTime = `${hours}:${minutes}`;

    return {
      date: formattedDate,
      start_time: formattedTime,
    };
  } catch (err) {
    console.error('Error parsing availability:', err.message);
    return null;
  }
}

module.exports = { extractAvailability };
