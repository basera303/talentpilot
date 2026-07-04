/**
 * Seeds the database with a realistic dataset: 1 recruiter, 4 hiring
 * campaigns, 100+ resumes generated as real .txt files and pushed through
 * the ACTUAL resumeParser + ranking engine (same code path as a live
 * upload), plus candidate accounts and a resulting email automation log.
 *
 * Run with:  npm run seed   (from backend/)
 * Safe to re-run: it wipes and rebuilds all seed data each time.
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { parseResume } = require('../services/resumeParser');
const { scoreResume } = require('../services/ranking');
const { notifyStatusChange } = require('../services/emailService');
const { generateResume } = require('./resumeGenerator');

const SAMPLE_DIR = path.join(__dirname, '..', '..', 'sample-data', 'resumes');

const CAMPAIGNS = [
  {
    title: 'Frontend Developer',
    company: 'Acme Inc',
    requiredSkills: ['react', 'javascript', 'tailwind', 'node.js'],
    minExperience: 2,
    education: 'B.Tech in Computer Science or equivalent',
    salary: '₹12-18 LPA',
    shortlistPercent: 65,
    resumeCount: 32
  },
  {
    title: 'Backend Developer',
    company: 'Acme Inc',
    requiredSkills: ['node.js', 'express', 'mongodb', 'docker', 'redis'],
    minExperience: 3,
    education: 'B.Tech in Computer Science or equivalent',
    salary: '₹15-22 LPA',
    shortlistPercent: 65,
    resumeCount: 30
  },
  {
    title: 'Machine Learning Engineer',
    company: 'Nimbus Analytics',
    requiredSkills: ['python', 'machine learning', 'tensorflow', 'sql'],
    minExperience: 2,
    education: "Bachelor's or Master's in Computer Science, Data Science, or related field",
    salary: '₹18-28 LPA',
    shortlistPercent: 60,
    resumeCount: 28
  },
  {
    title: 'DevOps Engineer',
    company: 'Nimbus Analytics',
    requiredSkills: ['docker', 'kubernetes', 'aws', 'terraform', 'ci/cd'],
    minExperience: 3,
    education: "Bachelor's in Computer Science or equivalent practical experience",
    salary: '₹16-24 LPA',
    shortlistPercent: 60,
    resumeCount: 26
  }
];

async function seed() {
  console.log('Seeding TalentPilot AI database…\n');

  // ---- reset ----
  db.set('users', []).write();
  db.set('candidates', []).write();
  db.set('campaigns', []).write();
  db.set('resumes', []).write();
  db.set('interviews', []).write();
  db.set('submissions', []).write();
  db.set('emails', []).write();
  fs.rmSync(SAMPLE_DIR, { recursive: true, force: true });
  fs.mkdirSync(SAMPLE_DIR, { recursive: true });

  // ---- recruiter account ----
  const recruiterPassword = await bcrypt.hash('Demo@1234', 10);
  const recruiter = {
    id: uuidv4(),
    name: 'Jane Recruiter',
    email: 'demo.recruiter@talentpilot.ai',
    password: recruiterPassword,
    role: 'recruiter',
    company: 'Acme Inc',
    createdAt: new Date().toISOString()
  };
  db.get('users').push(recruiter).write();
  console.log(`Recruiter login → demo.recruiter@talentpilot.ai / Demo@1234\n`);

  // ---- candidate accounts (a handful get real logins tied to applications) ----
  const candidatePassword = await bcrypt.hash('Demo@1234', 10);
  const candidateAccounts = [];
  for (let i = 0; i < 6; i++) {
    const acc = {
      id: uuidv4(),
      name: `Candidate Demo ${i + 1}`,
      email: `candidate${i + 1}@example.com`,
      password: candidatePassword,
      role: 'candidate',
      createdAt: new Date().toISOString()
    };
    db.get('candidates').push(acc).write();
    candidateAccounts.push(acc);
  }
  console.log(`6 candidate logins → candidate1@example.com … candidate6@example.com / Demo@1234\n`);

  let totalResumes = 0;
  let totalShortlisted = 0;

  for (const campaignDef of CAMPAIGNS) {
    const campaign = {
      id: uuidv4(),
      title: campaignDef.title,
      company: campaignDef.company,
      requiredSkills: campaignDef.requiredSkills,
      minExperience: campaignDef.minExperience,
      education: campaignDef.education,
      salary: campaignDef.salary,
      shortlistPercent: campaignDef.shortlistPercent,
      recruiterId: recruiter.id,
      createdAt: new Date().toISOString()
    };
    db.get('campaigns').push(campaign).write();

    const campaignDir = path.join(SAMPLE_DIR, slugify(campaignDef.title));
    fs.mkdirSync(campaignDir, { recursive: true });

    console.log(`Campaign: ${campaignDef.title} (${campaignDef.company}) — generating ${campaignDef.resumeCount} resumes…`);

    for (let i = 0; i < campaignDef.resumeCount; i++) {
      // spread strength across the batch: some strong, some weak, most mid-range
      const strength = Math.min(1, Math.max(0.05, gaussianAround(0.35, 0.28)));
      const { name, email, text } = generateResume({
        skillPool: campaignDef.requiredSkills,
        strength,
        index: `${slugify(campaignDef.title)}_${i}`
      });

      const filePath = path.join(campaignDir, `resume_${i + 1}.txt`);
      fs.writeFileSync(filePath, text, 'utf-8');

      // run the REAL parser + ranking engine on the generated file
      const parsed = await parseResume(filePath, `resume_${i + 1}.txt`);
      const score = scoreResume(parsed, campaign);

      // tie the first few resumes of the first two campaigns to real candidate accounts
      const candidateId =
        campaignDef.title === 'Frontend Developer' && i < 3 ? candidateAccounts[i].id :
        campaignDef.title === 'Backend Developer' && i < 3 ? candidateAccounts[i + 3].id :
        null;

      const record = {
        id: uuidv4(),
        campaignId: campaign.id,
        candidateId,
        fileName: `resume_${i + 1}.txt`,
        storedPath: filePath,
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

      totalResumes++;
      if (record.status === 'shortlisted') totalShortlisted++;
    }
  }

  // ---- a few coding submissions so the coding-results panel has data ----
  const { runSubmission } = require('../services/codeRunner');
  const someShortlisted = db.get('resumes').filter({ status: 'shortlisted' }).take(8).value();
  const sampleSolutions = {
    'two-sum': 'function solve(nums, target) { const m = {}; for (let i=0;i<nums.length;i++){ if (m[target-nums[i]] !== undefined) return [m[target-nums[i]], i]; m[nums[i]] = i; } }',
    'palindrome-check': 'function solve(str) { const s = str.toLowerCase(); return s === s.split("").reverse().join(""); }',
    'fibonacci': 'function solve(n) { if (n < 2) return n; let a=0,b=1; for (let i=2;i<=n;i++){ [a,b]=[b,a+b]; } return b; }'
  };
  for (const resume of someShortlisted) {
    const problemId = pick(Object.keys(sampleSolutions));
    const result = runSubmission(problemId, sampleSolutions[problemId]);
    db.get('submissions').push({
      id: uuidv4(),
      resumeId: resume.id,
      problemId,
      code: sampleSolutions[problemId],
      ...result,
      integrity: { tabSwitches: Math.floor(Math.random() * 3), pasteEvents: Math.floor(Math.random() * 2), timeSpentSeconds: 300 + Math.floor(Math.random() * 600) },
      submittedAt: new Date().toISOString()
    }).write();
  }

  console.log(`\nDone.`);
  console.log(`  Campaigns:        ${CAMPAIGNS.length}`);
  console.log(`  Resumes:          ${totalResumes}`);
  console.log(`  Shortlisted:      ${totalShortlisted}`);
  console.log(`  Emails sent:      ${db.get('emails').size().value()}`);
  console.log(`  Coding submissions: ${someShortlisted.length}`);
  console.log(`\nStart the backend (npm run dev) and log in as demo.recruiter@talentpilot.ai / Demo@1234`);
}

function slugify(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-'); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
// Box-Muller-ish approximation clamped to [0,1], used only to spread resume "strength"
function gaussianAround(mean, spread) {
  const u1 = Math.random(), u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * spread;
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
