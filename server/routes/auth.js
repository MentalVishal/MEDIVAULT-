const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, asyncH, httpError } = require('../middleware/auth');

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', asyncH(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) throw httpError(400, 'Name, email and password are required');
  if (await User.exists({ email: String(email).toLowerCase() })) throw httpError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, password });
  res.status(201).json({ token: sign(user._id), user });
}));

router.post('/login', asyncH(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email and password are required');
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw httpError(401, 'Incorrect email or password');
  if (!user.isActive) throw httpError(403, 'This account has been deactivated. Contact support.');
  res.json({ token: sign(user._id), user });
}));

router.get('/me', protect, (req, res) => res.json(req.user));

router.put('/me', protect, asyncH(async (req, res) => {
  const { name, emailReminders } = req.body;
  if (name) req.user.name = name;
  if (typeof emailReminders === 'boolean') req.user.emailReminders = emailReminders;
  await req.user.save();
  res.json(req.user);
}));

module.exports = router;
