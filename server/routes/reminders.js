const router = require('express').Router();
const { protect, asyncH, httpError } = require('../middleware/auth');
const Reminder = require('../models/Reminder');
const { parseLocalDate } = require('../services/reminders');

router.use(protect);

// GET /api/reminders?date=YYYY-MM-DD (defaults to today)
router.get('/', asyncH(async (req, res) => {
  const day = req.query.date ? parseLocalDate(req.query.date) : new Date();
  if (!day) throw httpError(400, 'Invalid date');
  day.setHours(0, 0, 0, 0);
  const next = new Date(day);
  next.setDate(next.getDate() + 1);
  res.json(
    await Reminder.find({ user: req.user._id, reminderTime: { $gte: day, $lt: next } })
      .sort({ reminderTime: 1 })
      .populate('medicine', 'medicineName dosage instructions')
      .populate('member', 'name relation')
  );
}));

router.patch('/:id', asyncH(async (req, res) => {
  const { status } = req.body;
  if (!['pending', 'taken', 'missed'].includes(status)) throw httpError(400, 'Invalid status');
  const r = await Reminder.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { status, notified: true }, { new: true })
    .populate('medicine', 'medicineName dosage instructions')
    .populate('member', 'name relation');
  if (!r) throw httpError(404, 'Reminder not found');
  res.json(r);
}));

module.exports = router;
