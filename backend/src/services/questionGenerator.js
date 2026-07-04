/**
 * Generates a personalized interview question set from a candidate's parsed
 * resume. This template-based engine runs with zero external dependencies.
 *
 * ---- Plugging in a real LLM (e.g. Claude) ----
 * Replace the body of `generateQuestions` with a call to the Anthropic API:
 *
 *   const resp = await fetch('https://api.anthropic.com/v1/messages', {
 *     method: 'POST',
 *     headers: {
 *       'x-api-key': process.env.ANTHROPIC_API_KEY,
 *       'anthropic-version': '2023-06-01',
 *       'content-type': 'application/json'
 *     },
 *     body: JSON.stringify({
 *       model: 'claude-sonnet-4-6',
 *       max_tokens: 1000,
 *       messages: [{
 *         role: 'user',
 *         content: `Given this candidate resume data: ${JSON.stringify(parsedResume)}
 *           and job requirements: ${JSON.stringify(campaign)},
 *           generate 8 interview questions with adaptive difficulty. Return JSON only.`
 *       }]
 *     })
 *   });
 *
 * Keep the return shape identical to what's below so the rest of the app
 * (interview routes, frontend) doesn't need to change.
 */

const SKILL_QUESTION_BANK = {
  react: [
    'Walk me through how React reconciles the virtual DOM. Why does it matter for performance?',
    'How would you prevent unnecessary re-renders in a large component tree?'
  ],
  'node.js': [
    'How does the Node.js event loop handle concurrent I/O without multiple threads?',
    'How would you handle an unhandled promise rejection in a production service?'
  ],
  nodejs: [
    'How does the Node.js event loop handle concurrent I/O without multiple threads?'
  ],
  docker: [
    'Explain the difference between a Docker image and a container.',
    'How would you reduce the size of a production Docker image for a Node.js app?'
  ],
  jwt: [
    'How does JWT authentication work end-to-end, and where should the token be stored on the client?',
    'What are the risks of storing a JWT in localStorage vs an httpOnly cookie?'
  ],
  mongodb: [
    'When would you choose MongoDB over a relational database like PostgreSQL?'
  ],
  postgres: [
    'How would you design indexes for a table with a million+ rows queried by candidate name and skill?'
  ],
  aws: [
    'Which AWS services would you use to store and serve uploaded resume files at scale?'
  ],
  python: [
    'How does Python\'s GIL affect multi-threaded workloads, and how would you work around it?'
  ]
};

const GENERIC_QUESTIONS = {
  easy: [
    'Tell me about a project you\'re most proud of and why.',
    'What was the biggest technical challenge in your most recent project?'
  ],
  medium: [
    'How did you handle authentication and authorization in your project?',
    'What trade-offs did you consider when choosing your tech stack?'
  ],
  hard: [
    'How would you scale this project to handle 100x the current load?',
    'Walk me through a bug that was hard to track down. How did you debug it?'
  ]
};

function generateQuestions(parsedResume) {
  const skills = parsedResume.skills || [];
  const skillQuestions = [];
  skills.forEach(skill => {
    if (SKILL_QUESTION_BANK[skill]) {
      skillQuestions.push(...SKILL_QUESTION_BANK[skill].map(q => ({
        text: q, source: `skill:${skill}`, difficulty: 'medium'
      })));
    }
  });

  const projectQuestions = (parsedResume.projects || []).slice(0, 3).map(p => ({
    text: `You mentioned "${p}" — walk me through your role, the architecture, and one challenge you faced.`,
    source: 'project',
    difficulty: 'medium'
  }));

  const set = [
    { text: GENERIC_QUESTIONS.easy[0], source: 'generic', difficulty: 'easy' },
    ...projectQuestions,
    ...skillQuestions.slice(0, 3),
    { text: GENERIC_QUESTIONS.hard[0], source: 'generic', difficulty: 'hard' }
  ];

  return set.map((q, i) => ({ id: `q_${i + 1}`, ...q }));
}

/**
 * Adaptive follow-up: given previous answer correctness (mocked here as a
 * 1-5 self/recruiter rating), pick the next difficulty level.
 */
function nextDifficulty(currentDifficulty, lastScore) {
  const order = ['easy', 'medium', 'hard'];
  let idx = order.indexOf(currentDifficulty);
  if (lastScore >= 4 && idx < order.length - 1) idx += 1;
  else if (lastScore <= 2 && idx > 0) idx -= 1;
  return order[idx];
}

module.exports = { generateQuestions, nextDifficulty };
