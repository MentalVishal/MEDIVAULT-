const cron = require('node-cron');
const Reminder = require('../models/Reminder');
const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');
const { sendMail } = require('./mailer');

const time = (d) => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

async function tick() {
  const now = new Date();

  // 1. Medicine reminders that have just become due
  const due = await Reminder.find({ status: 'pending', notified: false, reminderTime: { $lte: now } })
    .populate('medicine')
    .populate('member', 'name')
    .populate('user', 'email name emailReminders');
  for (const r of due) {
    r.notified = true;
    await r.save();
    if (!r.medicine || !r.member || !r.user) continue;
    const title = `Time for ${r.medicine.medicineName}`;
    const message = `${r.member.name} · ${r.medicine.dosage} · scheduled ${time(r.reminderTime)}`;
    await Notification.create({ user: r.user._id, title, message, type: 'medicine', link: '/app' });
    if (r.user.emailReminders) {
      await sendMail({ to: r.user.email, subject: `MediVault: ${title}`, text: `${message}\n\nOpen MediVault to mark it as taken.` });
    }
  }

  // 2. Doses ignored for 2+ hours become "missed"
  await Reminder.updateMany(
    { status: 'pending', reminderTime: { $lt: new Date(now - 2 * 3600 * 1000) } },
    { status: 'missed' }
  );

  // 3. Appointments happening within the next 24 hours
  const soon = await Appointment.find({
    status: 'Upcoming',
    notified: false,
    appointmentDate: { $gte: now, $lte: new Date(+now + 24 * 3600 * 1000) },
  })
    .populate('member', 'name')
    .populate('user', 'email emailReminders');
  for (const a of soon) {
    a.notified = true;
    await a.save();
    if (!a.member || !a.user) continue;
    const title = `Appointment with ${a.doctorName}`;
    const message = `${a.member.name} · ${a.hospitalName} · ${a.appointmentDate.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`;
    await Notification.create({ user: a.user._id, title, message, type: 'appointment', link: '/app/appointments' });
    if (a.user.emailReminders) {
      await sendMail({ to: a.user.email, subject: `MediVault: ${title} is coming up`, text: message });
    }
  }
}

exports.start = () => {
  cron.schedule('* * * * *', () => tick().catch((e) => console.error('Scheduler error:', e.message)));
  console.log('Reminder scheduler running (every minute)');
};
