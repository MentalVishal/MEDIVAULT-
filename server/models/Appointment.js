const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    member: { type: mongoose.Schema.Types.ObjectId, ref: 'FamilyMember', required: true },
    doctorName: { type: String, required: [true, 'Doctor name is required'], trim: true, maxlength: 80 },
    hospitalName: { type: String, required: [true, 'Hospital or clinic is required'], trim: true, maxlength: 100 },
    appointmentDate: { type: Date, required: [true, 'Appointment date is required'] },
    purpose: { type: String, trim: true, maxlength: 200 },
    status: { type: String, enum: ['Upcoming', 'Completed', 'Cancelled'], default: 'Upcoming' },
    notified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', schema);
