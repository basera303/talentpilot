const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { generateQuestions, nextDifficulty } = require('../services/questionGenerator');

const router = express.Router();

// Generate (or fetch existing) interview question set for a resume
router.post('/generate/:resumeId', requireAuth(), (req, res) => {
  const resume = db.get('resumes').find({ id: req.params.resumeId }).value();
  if (!resume) return res.status(404).json({ error: 'Resume not found' });

  let interview = db.get('interviews').find({ resumeId: resume.id }).value();
  if (interview) return res.json(interview);

  const questions = generateQuestions(resume);
  interview = {
    id: uuidv4(),
    resumeId: resume.id,
    campaignId: resume.campaignId,
    questions,
    answers: [],
    currentDifficulty: 'easy',
    status: 'in_progress',
    createdAt: new Date().toISOString()
  };
  db.get('interviews').push(interview).write();
  res.status(201).json(interview);
});

// Submit an answer + recruiter/self rating (1-5), get adaptive next difficulty
router.post('/:id/answer', requireAuth(), (req, res) => {
  const { questionId, answerText, rating } = req.body;
  const interviewRef = db.get('interviews').find({ id: req.params.id });
  const interview = interviewRef.value();
  if (!interview) return res.status(404).json({ error: 'Interview not found' });

  const answers = [...interview.answers, { questionId, answerText, rating, answeredAt: new Date().toISOString() }];
  const nextDiff = nextDifficulty(interview.currentDifficulty, rating || 3);

  interviewRef.assign({ answers, currentDifficulty: nextDiff }).write();
  res.json({ answers, currentDifficulty: nextDiff });
});

router.patch('/:id/complete', requireAuth(), (req, res) => {
  const interviewRef = db.get('interviews').find({ id: req.params.id });
  if (!interviewRef.value()) return res.status(404).json({ error: 'Interview not found' });
  interviewRef.assign({ status: 'completed', completedAt: new Date().toISOString() }).write();
  res.json(interviewRef.value());
});

router.get('/:id', requireAuth(), (req, res) => {
  const interview = db.get('interviews').find({ id: req.params.id }).value();
  if (!interview) return res.status(404).json({ error: 'Interview not found' });
  res.json(interview);
});

module.exports = router;
