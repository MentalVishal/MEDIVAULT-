const router = require('express').Router();
const { protect, asyncH } = require('../middleware/auth');
const FamilyMember = require('../models/FamilyMember');
const MedicalRecord = require('../models/MedicalRecord');
const Medicine = require('../models/Medicine');
const Appointment = require('../models/Appointment');
const Reminder = require('../models/Reminder');

router.use(protect);

router.get('/', asyncH(async (req, res) => {
  const uid = req.user._id;
  const now = new Date();
  const dayStart = new Date(now); dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate() + 1);
  const weekAgo = new Date(dayStart); weekAgo.setDate(weekAgo.getDate() - 7);

  const [members, recordCount, activeMeds, upcomingCount, today, appointments, records, week] = await Promise.all([
    FamilyMember.find({ user: uid }).sort({ createdAt: 1 }),
    MedicalRecord.countDocuments({ user: uid }),
    Medicine.countDocuments({ user: uid, endDate: { $gte: dayStart } }),
    Appointment.countDocuments({ user: uid, status: 'Upcoming', appointmentDate: { $gte: now } }),
    Reminder.find({ user: uid, reminderTime: { $gte: dayStart, $lt: dayEnd } })
      .sort({ reminderTime: 1 })
      .populate('medicine', 'medicineName dosage instructions')
      .populate('member', 'name relation'),
    Appointment.find({ user: uid, status: 'Upcoming', appointmentDate: { $gte: now } })
      .sort({ appointmentDate: 1 }).limit(4).populate('member', 'name relation'),
    MedicalRecord.find({ user: uid }).sort({ uploadDate: -1 }).limit(4).populate('member', 'name'),
    Reminder.find({ user: uid, reminderTime: { $gte: weekAgo, $lt: now } }).select('status'),
  ]);

  const taken = week.filter((r) => r.status === 'taken').length;
  res.json({
    counts: { members: members.length, records: recordCount, medicines: activeMeds, appointments: upcomingCount },
    members,
    today,
    appointments,
    records,
    adherence: { taken, total: week.length, percent: week.length ? Math.round((taken / week.length) * 100) : null },
  });
}));

module.exports = router;
