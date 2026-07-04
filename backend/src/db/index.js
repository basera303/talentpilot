const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const adapter = new FileSync(path.join(dataDir, 'db.json'));
const db = low(adapter);

db.defaults({
  users: [],       // recruiters & admins
  candidates: [],  // candidate accounts
  campaigns: [],   // job campaigns
  resumes: [],     // parsed resumes linked to campaign + candidate
  interviews: [],  // generated interview sessions
  submissions: [], // coding assessment submissions
  emails: []       // automated email log (interview invites, rejections, etc.)
}).write();

module.exports = db;
