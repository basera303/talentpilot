const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Email history for a specific resume/candidate
router.get('/resume/:resumeId', requireAuth(), (req, res) => {
  const emails = db.get('emails').filter({ resumeId: req.params.resumeId }).value();
  res.json(emails);
});

// Full email log (recruiter/admin) - useful to demo "email automation" end to end
router.get('/', requireAuth(['recruiter', 'admin']), (req, res) => {
  const emails = db.get('emails').sortBy('sentAt').reverse().value();
  res.json(emails);
});

module.exports = router;
