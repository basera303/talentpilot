const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Create campaign
router.post('/', requireAuth(['recruiter', 'admin']), (req, res) => {
  const { title, company, requiredSkills, minExperience, education, salary, shortlistPercent } = req.body;
  if (!title || !company) return res.status(400).json({ error: 'title and company are required' });

  const campaign = {
    id: uuidv4(),
    title,
    company,
    requiredSkills: requiredSkills || [],
    minExperience: minExperience || 0,
    education: education || '',
    salary: salary || '',
    shortlistPercent: shortlistPercent || 70,
    recruiterId: req.user.id,
    createdAt: new Date().toISOString()
  };
  db.get('campaigns').push(campaign).write();
  res.status(201).json(campaign);
});

// List campaigns for logged-in recruiter
router.get('/', requireAuth(['recruiter', 'admin']), (req, res) => {
  const campaigns = db.get('campaigns').filter({ recruiterId: req.user.id }).value();
  res.json(campaigns);
});

// Public: list open campaigns (for candidates to apply)
router.get('/public', (req, res) => {
  const campaigns = db.get('campaigns').value().map(c => ({
    id: c.id, title: c.title, company: c.company, requiredSkills: c.requiredSkills,
    minExperience: c.minExperience, salary: c.salary
  }));
  res.json(campaigns);
});

// Get single campaign
router.get('/:id', requireAuth(), (req, res) => {
  const campaign = db.get('campaigns').find({ id: req.params.id }).value();
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  res.json(campaign);
});

module.exports = router;
