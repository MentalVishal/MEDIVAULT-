const router = require("express").Router();
const { protect, adminOnly, asyncH, httpError } = require("../middleware/auth");
const User = require("../models/User");
const FamilyMember = require("../models/FamilyMember");
const MedicalRecord = require("../models/MedicalRecord");
const Medicine = require("../models/Medicine");
const Appointment = require("../models/Appointment");
const Reminder = require("../models/Reminder");
const { removeUserData } = require("../services/cascade");
const Feedback = require("../models/Feedback");

router.use(protect, adminOnly);

router.get(
  "/stats",
  asyncH(async (req, res) => {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - 6);
    const [users, members, records, medicines, appointments, sent, signups] =
      await Promise.all([
        User.countDocuments({ role: "user" }),
        FamilyMember.countDocuments(),
        MedicalRecord.countDocuments(),
        Medicine.countDocuments(),
        Appointment.countDocuments(),
        Reminder.countDocuments({ notified: true }),
        User.aggregate([
          { $match: { role: "user", createdAt: { $gte: since } } },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
              },
              count: { $sum: 1 },
            },
          },
        ]),
      ]);
    const map = Object.fromEntries(signups.map((s) => [s._id, s.count]));
    const series = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(since);
      d.setDate(d.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return { date: key, count: map[key] || 0 };
    });
    res.json({
      users,
      members,
      records,
      medicines,
      appointments,
      remindersSent: sent,
      signups: series,
    });
  }),
);

router.get(
  "/users",
  asyncH(async (req, res) => {
    const users = await User.find({ role: "user" })
      .sort({ createdAt: -1 })
      .lean();
    const counts = await FamilyMember.aggregate([
      { $group: { _id: "$user", n: { $sum: 1 } } },
    ]);
    const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    res.json(
      users.map((u) => ({
        ...u,
        password: undefined,
        members: map[String(u._id)] || 0,
      })),
    );
  }),
);

router.patch(
  "/users/:id/toggle",
  asyncH(async (req, res) => {
    const user = await User.findOne({ _id: req.params.id, role: "user" });
    if (!user) throw httpError(404, "User not found");
    user.isActive = !user.isActive;
    await user.save();
    res.json(user);
  }),
);

router.delete(
  "/users/:id",
  asyncH(async (req, res) => {
    const user = await User.findOne({ _id: req.params.id, role: "user" });
    if (!user) throw httpError(404, "User not found");
    await removeUserData(user._id);
    res.json({ message: "User and all linked data removed" });
  }),
);

// Metadata only: admins can monitor uploads but cannot open private medical files.
router.get(
  "/records",
  asyncH(async (req, res) => {
    res.json(
      await MedicalRecord.find()
        .sort({ uploadDate: -1 })
        .limit(50)
        .select("-filePath")
        .populate("user", "name email")
        .populate("member", "name"),
    );
  }),
);

router.get(
  "/feedback",
  asyncH(async (req, res) => {
    res.json(await Feedback.find().sort({ createdAt: -1 }).limit(100));
  }),
);

router.patch(
  "/feedback/:id/read",
  asyncH(async (req, res) => {
    const f = await Feedback.findByIdAndUpdate(
      req.params.id,
      { read: true },
      { new: true },
    );
    if (!f) throw httpError(404, "Message not found");
    res.json(f);
  }),
);

router.delete(
  "/feedback/:id",
  asyncH(async (req, res) => {
    const r = await Feedback.deleteOne({ _id: req.params.id });
    if (!r.deletedCount) throw httpError(404, "Message not found");
    res.json({ message: "Deleted" });
  }),
);

module.exports = router;
