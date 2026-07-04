const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Krishna', 'Ishaan', 'Kabir',
  'Ananya', 'Diya', 'Saanvi', 'Myra', 'Aadhya', 'Riya', 'Ira', 'Prisha', 'Anika', 'Navya',
  'Rohan', 'Karan', 'Nikhil', 'Rahul', 'Amit', 'Sanjay', 'Priya', 'Neha', 'Pooja', 'Kavya',
  'James', 'Michael', 'Daniel', 'David', 'Ethan', 'Olivia', 'Emma', 'Sophia', 'Ava', 'Mia',
  'Wei', 'Jun', 'Hiro', 'Yuki', 'Chen', 'Fatima', 'Ali', 'Omar', 'Layla', 'Zara'
];
const LAST_NAMES = [
  'Sharma', 'Verma', 'Gupta', 'Patel', 'Iyer', 'Nair', 'Reddy', 'Rao', 'Singh', 'Kumar',
  'Mehta', 'Shah', 'Joshi', 'Kapoor', 'Malhotra', 'Chatterjee', 'Bose', 'Das', 'Pillai', 'Menon',
  'Smith', 'Johnson', 'Williams', 'Brown', 'Chen', 'Wang', 'Lee', 'Kim', 'Tanaka', 'Suzuki',
  'Khan', 'Ahmed', 'Hussain', 'Ibrahim', 'Al-Farsi'
];
const COLLEGES = [
  'IIT Delhi', 'IIT Bombay', 'IIT Madras', 'BITS Pilani', 'NIT Trichy', 'VIT Vellore',
  'Delhi University', 'Anna University', 'Stanford University', 'UC Berkeley',
  'National University of Singapore', 'University of Toronto'
];
const DEGREES = ['B.Tech in Computer Science', 'B.E. in Information Technology', 'M.Tech in Computer Science', 'B.Sc in Computer Science', 'MCA'];

const PROJECT_TEMPLATES = {
  react: 'Project: {p} — Built a responsive web application using React, {extra1} and {extra2} with a component-driven architecture.',
  'node.js': 'Project: {p} — Developed a REST API backend using Node.js and {extra1}, handling authentication with JWT.',
  python: 'Project: {p} — Built a data pipeline in Python using {extra1} to process and analyze large datasets.',
  docker: 'Project: {p} — Containerized a microservices application using Docker and deployed it with {extra1}.',
  'machine learning': 'Project: {p} — Trained a machine learning model using {extra1} to predict outcomes from structured data.',
  aws: 'Project: {p} — Deployed a scalable cloud application on AWS using {extra1} and S3 for storage.'
};
const PROJECT_NAMES = [
  'Netflix Clone', 'E-commerce Dashboard', 'Task Management App', 'Real-time Chat App',
  'Expense Tracker', 'Recipe Finder', 'Job Board Platform', 'Weather Analytics Tool',
  'Social Media Analyzer', 'Inventory Management System', 'Portfolio Website Builder',
  'Video Streaming Service', 'Fitness Tracking App', 'Blogging Platform', 'Movie Recommendation Engine'
];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function pickN(arr, n) {
  const copy = [...arr];
  const out = [];
  for (let i = 0; i < n && copy.length; i++) {
    out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
  }
  return out;
}
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

/**
 * Generates one synthetic resume as plain text, biased toward a given skill
 * pool so campaigns end up with a realistic spread of strong/weak matches.
 *
 * `strength` in [0,1] roughly controls how many of the campaign's target
 * skills show up on the resume (used to create a realistic score spread).
 */
function generateResume({ skillPool, strength, index }) {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const name = `${first} ${last}`;
  const email = `${first.toLowerCase()}.${last.toLowerCase()}${index}@example.com`;
  const phone = `+91 ${randInt(70000, 99999)} ${randInt(10000, 99999)}`;
  const experience = Math.max(0, Math.round(strength * randInt(1, 8) + randInt(0, 2)));

  const targetSkillCount = Math.max(1, Math.round(skillPool.length * strength));
  const skills = pickN(skillPool, Math.min(skillPool.length, targetSkillCount + randInt(0, 1)));
  // sprinkle in a couple of unrelated skills for realism
  const extras = pickN(['git', 'html', 'css', 'graphql', 'redis', 'sql'], randInt(0, 2));
  const allSkills = [...new Set([...skills, ...extras])];

  const numProjects = randInt(1, 3);
  const projectLines = [];
  for (let i = 0; i < numProjects; i++) {
    const templKey = allSkills.find(s => PROJECT_TEMPLATES[s]) || 'node.js';
    const template = PROJECT_TEMPLATES[templKey] || PROJECT_TEMPLATES['node.js'];
    const others = allSkills.filter(s => s !== templKey);
    projectLines.push(
      template
        .replace('{p}', pick(PROJECT_NAMES))
        .replace('{extra1}', others[0] || 'JavaScript')
        .replace('{extra2}', others[1] || 'CSS')
    );
  }

  const hasGithub = Math.random() > 0.3;
  const hasLinkedin = Math.random() > 0.2;

  const lines = [
    name,
    email,
    phone,
    hasGithub ? `github.com/${first.toLowerCase()}${last.toLowerCase()}` : '',
    hasLinkedin ? `linkedin.com/in/${first.toLowerCase()}-${last.toLowerCase()}` : '',
    '',
    `Experience: ${experience} years of experience as a Software Engineer`,
    '',
    `Skills: ${allSkills.join(', ')}`,
    '',
    'Projects:',
    ...projectLines,
    '',
    `Education: ${pick(DEGREES)}, ${pick(COLLEGES)}`
  ].filter(Boolean);

  return { name, email, text: lines.join('\n') };
}

module.exports = { generateResume, PROJECT_NAMES };
