const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { listProblems, runSubmission } = require('../services/codeRunner');

const router = express.Router();

router.get('/problems', requireAuth(), (req, res) => {
  res.json(listProblems());
});

router.post('/submit', requireAuth(), (req, res) => {
  const { problemId, code, resumeId, integrity } = req.body;
  if (!problemId || !code) return res.status(400).json({ error: 'problemId and code are required' });

  try {
    const result = runSubmission(problemId, code);
    const record = {
      id: uuidv4(),
      resumeId: resumeId || null,
      problemId,
      code,
      ...result,
      integrity: {
        tabSwitches: integrity?.tabSwitches || 0,
        pasteEvents: integrity?.pasteEvents || 0,
        timeSpentSeconds: integrity?.timeSpentSeconds || 0
      },
      submittedAt: new Date().toISOString()
    };
    db.get('submissions').push(record).write();
    res.json(record);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/submissions/:resumeId', requireAuth(), (req, res) => {
  const subs = db.get('submissions').filter({ resumeId: req.params.resumeId }).value();
  res.json(subs);
});

module.exports = router;
