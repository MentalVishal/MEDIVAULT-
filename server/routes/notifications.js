const router = require('express').Router();
const { protect, asyncH, httpError } = require('../middleware/auth');
const Notification = require('../models/Notification');

router.use(protect);

router.get('/', asyncH(async (req, res) => {
  res.json(await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100));
}));

router.get('/unread-count', asyncH(async (req, res) => {
  res.json({ count: await Notification.countDocuments({ user: req.user._id, read: false }) });
}));

router.patch('/read-all', asyncH(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ message: 'ok' });
}));

router.patch('/:id/read', asyncH(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { read: true });
  res.json({ message: 'ok' });
}));

router.delete('/:id', asyncH(async (req, res) => {
  const r = await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!r.deletedCount) throw httpError(404, 'Not found');
  res.json({ message: 'Deleted' });
}));

module.exports = router;
