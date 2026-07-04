const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { parseResume } = require('../services/resumeParser');
const { scoreResume } = require('../services/ranking');
const { notifyStatusChange } = require('../services/emailService');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${uuidv4()}${path.extname(file.originalname)}`)
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['.pdf', '.docx', '.txt'].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Only PDF, DOCX, or TXT files are allowed'), ok);
  }
});

// Bulk upload resumes for a campaign (recruiter). Processed synchronously
// for simplicity; swap for a BullMQ/Redis queue at scale (see README).
router.post('/upload/:campaignId', requireAuth(['recruiter', 'admin']), upload.array('resumes', 100), async (req, res) => {
  const campaign = db.get('campaigns').find({ id: req.params.campaignId }).value();
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  if (!req.files || !req.files.length) return res.status(400).json({ error: 'No files uploaded' });

  const results = [];
  for (const file of req.files) {
    try {
      const parsed = await parseResume(file.path, file.originalname);
      const score = scoreResume(parsed, campaign);

      // de-duplicate by email within this campaign
      const dup = db.get('resumes')
        .find(r => r.campaignId === campaign.id && r.email === parsed.email)
        .value();
      if (dup) {
        results.push({ file: file.originalname, status: 'duplicate', email: parsed.email });
        continue;
      }

      const record = {
        id: uuidv4(),
        campaignId: campaign.id,
        fileName: file.originalname,
        storedPath: file.path,
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone,
        skills: parsed.skills,
        experienceYears: parsed.experienceYears,
        links: parsed.links,
        projects: parsed.projects,
        ...score,
        status: score.overallMatch >= campaign.shortlistPercent ? 'shortlisted' : 'reviewed',
        uploadedAt: new Date().toISOString()
      };
      db.get('resumes').push(record).write();
      notifyStatusChange(record, campaign, record.status === 'shortlisted' ? 'shortlisted' : null);
      results.push({ file: file.originalname, status: 'parsed', id: record.id, overallMatch: score.overallMatch });
    } catch (err) {
      results.push({ file: file.originalname, status: 'error', error: err.message });
    }
  }

  res.json({ processed: results.length, results });
});

// Candidate applies to a campaign with their own resume (single file, tied to their account)
router.post('/apply/:campaignId', requireAuth(['candidate']), upload.single('resume'), async (req, res) => {
  const campaign = db.get('campaigns').find({ id: req.params.campaignId }).value();
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  if (!req.file) return res.status(400).json({ error: 'No resume file uploaded' });

  const already = db.get('resumes')
    .find(r => r.campaignId === campaign.id && r.candidateId === req.user.id)
    .value();
  if (already) return res.status(409).json({ error: 'You have already applied to this campaign' });

  try {
    const parsed = await parseResume(req.file.path, req.file.originalname);
    const score = scoreResume(parsed, campaign);
    const record = {
      id: uuidv4(),
      campaignId: campaign.id,
      candidateId: req.user.id,
      fileName: req.file.originalname,
      storedPath: req.file.path,
      name: parsed.name !== 'Unknown Candidate' ? parsed.name : req.user.name,
      email: parsed.email || req.user.email,
      phone: parsed.phone,
      skills: parsed.skills,
      experienceYears: parsed.experienceYears,
      links: parsed.links,
      projects: parsed.projects,
      ...score,
      status: score.overallMatch >= campaign.shortlistPercent ? 'shortlisted' : 'reviewed',
      uploadedAt: new Date().toISOString()
    };
    db.get('resumes').push(record).write();
    notifyStatusChange(record, campaign, record.status === 'shortlisted' ? 'shortlisted' : null);
    res.status(201).json(record);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Candidate: list my own applications across all campaigns
router.get('/mine', requireAuth(['candidate']), (req, res) => {
  const mine = db.get('resumes').filter({ candidateId: req.user.id }).value();
  const withCampaign = mine.map(r => ({
    ...r,
    campaign: db.get('campaigns').find({ id: r.campaignId }).value()
  }));
  res.json(withCampaign);
});

// Ranked candidate list for a campaign
router.get('/campaign/:campaignId', requireAuth(['recruiter', 'admin']), (req, res) => {
  const resumes = db.get('resumes')
    .filter({ campaignId: req.params.campaignId })
    .sortBy('overallMatch')
    .reverse()
    .value();
  res.json(resumes);
});

// Single resume detail
router.get('/:id', requireAuth(), (req, res) => {
  const resume = db.get('resumes').find({ id: req.params.id }).value();
  if (!resume) return res.status(404).json({ error: 'Resume not found' });
  res.json(resume);
});

// Recruiter overrides AI status decision
router.patch('/:id/status', requireAuth(['recruiter', 'admin']), (req, res) => {
  const { status } = req.body; // 'shortlisted' | 'rejected' | 'hired' | 'hold' | 'reviewed'
  const resumeRef = db.get('resumes').find({ id: req.params.id });
  const resume = resumeRef.value();
  if (!resume) return res.status(404).json({ error: 'Resume not found' });

  resumeRef.assign({ status, statusUpdatedAt: new Date().toISOString() }).write();
  const updated = resumeRef.value();

  const campaign = db.get('campaigns').find({ id: resume.campaignId }).value();
  if (campaign) notifyStatusChange(updated, campaign, status);

  res.json(updated);
});

module.exports = router;
