const crud = require('./crud');
const Appointment = require('../models/Appointment');

module.exports = crud(
  Appointment,
  ['member', 'doctorName', 'hospitalName', 'appointmentDate', 'purpose', 'status'],
  {
    memberField: 'member',
    sort: { appointmentDate: 1 },
    populate: 'member',
    populateFields: 'name relation',
    resetOnChange: { field: 'appointmentDate', reset: 'notified' },
  }
);
