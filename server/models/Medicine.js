const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    member: { type: mongoose.Schema.Types.ObjectId, ref: 'FamilyMember', required: true, index: true },
    medicineName: { type: String, required: [true, 'Medicine name is required'], trim: true, maxlength: 80 },
    dosage: { type: String, required: [true, 'Dosage is required'], trim: true, maxlength: 60 },
    frequency: { type: String, required: true },
    times: { type: [String], validate: [(v) => v.length > 0, 'Add at least one reminder time'] },
    startDate: { type: Date, required: [true, 'Start date is required'] },
    endDate: { type: Date, required: [true, 'End date is required'] },
    instructions: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Medicine', schema);
