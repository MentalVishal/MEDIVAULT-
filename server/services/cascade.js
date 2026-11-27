const fs = require('fs');
const path = require('path');
const FamilyMember = require('../models/FamilyMember');
const MedicalRecord = require('../models/MedicalRecord');
const Medicine = require('../models/Medicine');
const Reminder = require('../models/Reminder');
const Appointment = require('../models/Appointment');
const EmergencyContact = require('../models/EmergencyContact');
const Notification = require('../models/Notification');
const User = require('../models/User');

const removeFile = (name) => fs.unlink(path.join(__dirname, '..', 'uploads', name), () => {});

exports.removeFile = removeFile;

exports.removeMemberData = async (memberId) => {
  const records = await MedicalRecord.find({ member: memberId });
  records.forEach((r) => removeFile(r.filePath));
  await Promise.all([
    MedicalRecord.deleteMany({ member: memberId }),
    Medicine.deleteMany({ member: memberId }),
    Reminder.deleteMany({ member: memberId }),
    Appointment.deleteMany({ member: memberId }),
    FamilyMember.deleteOne({ _id: memberId }),
  ]);
};

exports.removeUserData = async (userId) => {
  const members = await FamilyMember.find({ user: userId });
  for (const m of members) await exports.removeMemberData(m._id);
  await Promise.all([
    EmergencyContact.deleteMany({ user: userId }),
    Notification.deleteMany({ user: userId }),
    User.deleteOne({ _id: userId }),
  ]);
};
