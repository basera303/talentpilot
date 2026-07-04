const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

const KNOWN_SKILLS = [
  'javascript', 'typescript', 'react', 'next.js', 'nextjs', 'node.js', 'nodejs',
  'express', 'nestjs', 'python', 'django', 'flask', 'java', 'spring', 'c++', 'c#',
  'go', 'golang', 'rust', 'sql', 'postgresql', 'postgres', 'mysql', 'mongodb',
  'redis', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'graphql', 'rest api',
  'html', 'css', 'tailwind', 'bootstrap', 'git', 'ci/cd', 'jenkins', 'terraform',
  'websocket', 'socket.io', 'webrtc', 'machine learning', 'tensorflow', 'pytorch',
  'nlp', 'llm', 'bullmq', 'prisma', 'jwt', 'oauth', 'microservices'
];

/** Extract raw text from an uploaded resume file (pdf or docx). */
async function extractText(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const buffer = fs.readFileSync(filePath);

  if (ext === '.pdf') {
    const data = await pdfParse(buffer);
    return data.text;
  }
  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }
  if (ext === '.txt') {
    return buffer.toString('utf-8');
  }
  throw new Error(`Unsupported file type: ${ext}`);
}

function extractEmail(text) {
  const match = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0] : null;
}

function extractPhone(text) {
  const candidates = text.match(/(\+?\d[\d\-.\s()]{6,16}\d)/g);
  if (!candidates) return null;
  for (const c of candidates) {
    const digitCount = (c.match(/\d/g) || []).length;
    if (digitCount >= 7 && digitCount <= 13) {
      return c.trim().replace(/\s+/g, ' ').replace(/^[^\d+]+/, '');
    }
  }
  return null;
}

function extractName(text) {
  // Heuristic: first non-empty line that isn't an email/phone/heading keyword
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 5)) {
    if (
      !line.includes('@') &&
      !/\d{5,}/.test(line) &&
      line.length < 60 &&
      !/resume|curriculum vitae|cv/i.test(line)
    ) {
      return line;
    }
  }
  return 'Unknown Candidate';
}

function extractSkills(text) {
  const lower = text.toLowerCase();
  return KNOWN_SKILLS.filter(skill => lower.includes(skill));
}

function extractExperienceYears(text) {
  const patterns = [
    /(\d+)\+?\s*years?\s+of\s+experience/i,
    /experience[:\s]+(\d+)\+?\s*years?/i,
    /(\d+)\+?\s*years?\s+experience/i
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return parseInt(m[1], 10);
  }
  return 0;
}

function extractLinks(text) {
  const github = text.match(/github\.com\/[a-zA-Z0-9_-]+/i);
  const linkedin = text.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  return {
    github: github ? `https://${github[0]}` : null,
    linkedin: linkedin ? `https://${linkedin[0]}` : null
  };
}

function extractProjectSnippets(text) {
  // Grab lines near the word "Project" as lightweight project signals
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const projects = [];
  lines.forEach((line, i) => {
    if (/project/i.test(line) && line.length < 120 && line.replace(/project[s]?:?/i, '').trim().length > 0) {
      projects.push(line);
    }
  });
  return projects.slice(0, 8);
}

/** Full structured parse of a resume file. */
async function parseResume(filePath, originalName) {
  const text = await extractText(filePath, originalName);
  return {
    name: extractName(text),
    email: extractEmail(text),
    phone: extractPhone(text),
    skills: extractSkills(text),
    experienceYears: extractExperienceYears(text),
    links: extractLinks(text),
    projects: extractProjectSnippets(text),
    rawTextLength: text.length,
    rawText: text // kept so downstream steps (ranking, questions) can reuse it
  };
}

module.exports = { parseResume, extractText, KNOWN_SKILLS };
