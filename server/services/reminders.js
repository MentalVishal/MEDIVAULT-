const Reminder = require('../models/Reminder');

const MAX_DAYS = 90;

// "2026-11-26" -> local midnight (avoids UTC day-shift)
exports.parseLocalDate = (s) => {
  const str = String(s).slice(0, 10);
  const d = new Date(`${str}T00:00:00`);
  return isNaN(d) ? null : d;
};

exports.validateCourse = ({ times, startDate, endDate }) => {
  if (!Array.isArray(times) || !times.length) return 'Add at least one reminder time';
  if (!times.every((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) return 'Reminder times must be in HH:MM format';
  if (!startDate || !endDate) return 'Start and end dates are required';
  if (endDate < startDate) return 'End date cannot be before the start date';
  if ((endDate - startDate) / 86400000 > MAX_DAYS) return `A course can be at most ${MAX_DAYS} days`;
  return null;
};

// Creates one Reminder document per dose that is still in the future.
exports.generateReminders = async (med) => {
  const now = new Date();
  const docs = [];
  const last = new Date(med.endDate);
  last.setHours(0, 0, 0, 0);
  for (const d = new Date(med.startDate); d <= last; d.setDate(d.getDate() + 1)) {
    for (const t of [...new Set(med.times)]) {
      const [h, m] = t.split(':').map(Number);
      const at = new Date(d);
      at.setHours(h, m, 0, 0);
      if (at <= now) continue;
      docs.push({ user: med.user, member: med.member, medicine: med._id, reminderTime: at });
    }
  }
  if (docs.length) await Reminder.insertMany(docs);
  return docs.length;
};
