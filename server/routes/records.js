const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const { protect, asyncH, httpError } = require('../middleware/auth');
const upload = require('../middleware/upload');
const MedicalRecord = require('../models/MedicalRecord');
const FamilyMember = require('../models/FamilyMember');
const { removeFile } = require('../services/cascade');

router.use(protect);

router.get('/', asyncH(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.member) filter.member = req.query.member;
  res.json(await MedicalRecord.find(filter).sort({ uploadDate: -1 }).populate('member', 'name relation'));
}));

router.post('/', upload.single('file'), asyncH(async (req, res) => {
  const cleanup = () => req.file && removeFile(req.file.filename);
  try {
    if (!req.file) throw httpError(400, 'Choose a file to upload');
    const ok = await FamilyMember.exists({ _id: req.body.member, user: req.user._id });
    if (!ok) throw httpError(400, 'Choose a valid family member');
    const record = await MedicalRecord.create({
      user: req.user._id,
      member: req.body.member,
      category: req.body.category,
      description: req.body.description,
      fileName: req.file.originalname,
      filePath: req.file.filename,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
    });
    res.status(201).json(await record.populate('member', 'name relation'));
  } catch (err) {
    cleanup();
    throw err;
  }
}));

// Files are only served to their owner, never as public static content.
router.get('/:id/file', asyncH(async (req, res) => {
  const rec = await MedicalRecord.findOne({ _id: req.params.id, user: req.user._id });
  if (!rec) throw httpError(404, 'Record not found');
  const full = path.join(__dirname, '..', 'uploads', rec.filePath);
  if (!fs.existsSync(full)) throw httpError(404, 'File is missing on the server');
  res.setHeader('Content-Type', rec.fileType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(rec.fileName)}"`);
  res.sendFile(full);
}));

router.delete('/:id', asyncH(async (req, res) => {
  const rec = await MedicalRecord.findOne({ _id: req.params.id, user: req.user._id });
  if (!rec) throw httpError(404, 'Record not found');
  removeFile(rec.filePath);
  await rec.deleteOne();
  res.json({ message: 'Deleted' });
}));

module.exports = router;
