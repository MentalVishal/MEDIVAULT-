const router = require('express').Router();
const { protect, asyncH, httpError } = require('../middleware/auth');
const Medicine = require('../models/Medicine');
const Reminder = require('../models/Reminder');
const FamilyMember = require('../models/FamilyMember');
const { parseLocalDate, validateCourse, generateReminders } = require('../services/reminders');

router.use(protect);

const FIELDS = ['member', 'medicineName', 'dosage', 'frequency', 'times', 'instructions'];
const pick = (b) => FIELDS.reduce((o, k) => (b[k] !== undefined ? { ...o, [k]: b[k] } : o), {});

async function prepare(req) {
  const data = pick(req.body);
  data.startDate = parseLocalDate(req.body.startDate);
  data.endDate = parseLocalDate(req.body.endDate);
  const problem = validateCourse({ times: data.times, startDate: data.startDate, endDate: data.endDate });
  if (problem) throw httpError(400, problem);
  if (!(await FamilyMember.exists({ _id: data.member, user: req.user._id }))) throw httpError(400, 'Choose a valid family member');
  return data;
}

router.get('/', asyncH(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.member) filter.member = req.query.member;
  res.json(await Medicine.find(filter).sort({ endDate: -1 }).populate('member', 'name relation'));
}));

router.post('/', asyncH(async (req, res) => {
  const med = await Medicine.create({ ...(await prepare(req)), user: req.user._id });
  await generateReminders(med);
  res.status(201).json(await med.populate('member', 'name relation'));
}));

router.put('/:id', asyncH(async (req, res) => {
  const med = await Medicine.findOne({ _id: req.params.id, user: req.user._id });
  if (!med) throw httpError(404, 'Medicine not found');
  Object.assign(med, await prepare(req));
  await med.save();
  await Reminder.deleteMany({ medicine: med._id, status: 'pending', reminderTime: { $gte: new Date() } });
  await generateReminders(med);
  res.json(await med.populate('member', 'name relation'));
}));

router.delete('/:id', asyncH(async (req, res) => {
  const med = await Medicine.findOne({ _id: req.params.id, user: req.user._id });
  if (!med) throw httpError(404, 'Medicine not found');
  await Reminder.deleteMany({ medicine: med._id });
  await med.deleteOne();
  res.json({ message: 'Deleted' });
}));

module.exports = router;
