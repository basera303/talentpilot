const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

// role = 'recruiter' | 'candidate' | 'admin'
router.post('/register', async (req, res) => {
  const { name, email, password, role, company } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'name, email, password, role are required' });
  }
  const table = role === 'candidate' ? 'candidates' : 'users';
  const existing = db.get(table).find({ email }).value();
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const hashed = await bcrypt.hash(password, 10);
  const record = {
    id: uuidv4(),
    name,
    email,
    password: hashed,
    role: role === 'candidate' ? 'candidate' : role === 'admin' ? 'admin' : 'recruiter',
    company: company || null,
    createdAt: new Date().toISOString()
  };
  db.get(table).push(record).write();

  const token = jwt.sign({ id: record.id, email, role: record.role, name }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user: { id: record.id, name, email, role: record.role } });
});

router.post('/login', async (req, res) => {
  const { email, password, role } = req.body;
  const table = role === 'candidate' ? 'candidates' : 'users';
  const record = db.get(table).find({ email }).value();
  if (!record) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, record.password);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const token = jwt.sign(
    { id: record.id, email, role: record.role, name: record.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.json({ token, user: { id: record.id, name: record.name, email, role: record.role } });
});

module.exports = router;
