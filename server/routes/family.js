const crud = require('./crud');
const FamilyMember = require('../models/FamilyMember');
const { removeMemberData } = require('../services/cascade');

module.exports = crud(FamilyMember, ['name', 'age', 'gender', 'bloodGroup', 'relation', 'notes'], {
  sort: { createdAt: 1 },
  onDelete: (doc) => removeMemberData(doc._id),
});
