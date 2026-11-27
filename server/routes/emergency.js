const crud = require('./crud');
const EmergencyContact = require('../models/EmergencyContact');

module.exports = crud(EmergencyContact, ['name', 'phoneNumber', 'relation'], { sort: { createdAt: 1 } });
