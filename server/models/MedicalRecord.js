const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    member: { type: mongoose.Schema.Types.ObjectId, ref: 'FamilyMember', required: true, index: true },
    category: {
      type: String,
      enum: ['Prescription', 'Lab report', 'Scan / X-ray', 'Medical bill', 'Vaccination', 'Other'],
      default: 'Other',
    },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    fileType: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    description: { type: String, trim: true, maxlength: 300 },
  },
  { timestamps: { createdAt: 'uploadDate', updatedAt: false } }
);

module.exports = mongoose.model('MedicalRecord', schema);
