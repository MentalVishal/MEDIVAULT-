const express = require('express');
const { protect, asyncH, httpError } = require('../middleware/auth');
const FamilyMember = require('../models/FamilyMember');

const pick = (obj, keys) => keys.reduce((o, k) => (obj[k] !== undefined ? { ...o, [k]: obj[k] } : o), {});

// Owner-scoped CRUD router used by simple resources.
module.exports = (Model, fields, opts = {}) => {
  const router = express.Router();
  router.use(protect);

  const ensureMember = async (req, body) => {
    if (opts.memberField && body[opts.memberField]) {
      const ok = await FamilyMember.exists({ _id: body[opts.memberField], user: req.user._id });
      if (!ok) throw httpError(400, 'Choose a valid family member');
    }
  };

  router.get('/', asyncH(async (req, res) => {
    const filter = { user: req.user._id };
    if (opts.memberField && req.query.member) filter[opts.memberField] = req.query.member;
    let q = Model.find(filter).sort(opts.sort || { createdAt: -1 });
    if (opts.populate) q = q.populate(opts.populate, opts.populateFields);
    res.json(await q);
  }));

  router.post('/', asyncH(async (req, res) => {
    const body = pick(req.body, fields);
    await ensureMember(req, body);
    const doc = await Model.create({ ...body, user: req.user._id });
    res.status(201).json(opts.populate ? await doc.populate(opts.populate, opts.populateFields) : doc);
  }));

  router.put('/:id', asyncH(async (req, res) => {
    const doc = await Model.findOne({ _id: req.params.id, user: req.user._id });
    if (!doc) throw httpError(404, 'Not found');
    const body = pick(req.body, fields);
    await ensureMember(req, body);
    if (opts.resetOnChange && body[opts.resetOnChange.field] !== undefined) doc[opts.resetOnChange.reset] = false;
    Object.assign(doc, body);
    await doc.save();
    res.json(opts.populate ? await doc.populate(opts.populate, opts.populateFields) : doc);
  }));

  router.delete('/:id', asyncH(async (req, res) => {
    const doc = await Model.findOne({ _id: req.params.id, user: req.user._id });
    if (!doc) throw httpError(404, 'Not found');
    if (opts.onDelete) await opts.onDelete(doc);
    else await doc.deleteOne();
    res.json({ message: 'Deleted' });
  }));

  return router;
};
