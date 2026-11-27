const mongoose = require('mongoose');

const schema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: [true, 'Contact name is required'], trim: true, maxlength: 80 },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^[+()\d\s-]{7,18}$/, 'Enter a valid phone number'],
    },
    relation: { type: String, trim: true, maxlength: 40 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EmergencyContact', schema);
