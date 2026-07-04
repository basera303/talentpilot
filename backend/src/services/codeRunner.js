const vm = require('vm');

const PROBLEMS = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'easy',
    type: 'build',
    description: 'Given an array of integers `nums` and an integer `target`, return indices of the two numbers that add up to target. Implement `function solve(nums, target)`.',
    starterCode: 'function solve(nums, target) {\n  // your code here\n}',
    testCases: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] }
    ]
  },
  {
    id: 'palindrome-check',
    title: 'Valid Palindrome',
    difficulty: 'easy',
    type: 'build',
    description: 'Implement `function solve(str)` that returns true if the string is a palindrome (ignoring case), false otherwise.',
    starterCode: 'function solve(str) {\n  // your code here\n}',
    testCases: [
      { args: ['racecar'], expected: true },
      { args: ['hello'], expected: false },
      { args: ['Level'], expected: true }
    ]
  },
  {
    id: 'fibonacci',
    title: 'Nth Fibonacci',
    difficulty: 'medium',
    type: 'build',
    description: 'Implement `function solve(n)` that returns the nth Fibonacci number (0-indexed, solve(0) === 0, solve(1) === 1).',
    starterCode: 'function solve(n) {\n  // your code here\n}',
    testCases: [
      { args: [0], expected: 0 },
      { args: [1], expected: 1 },
      { args: [10], expected: 55 }
    ]
  },
  {
    id: 'debug-array-sum',
    title: 'Debug: Array Sum',
    difficulty: 'easy',
    type: 'debug',
    description: 'This `function solve(nums)` should return the sum of all numbers in the array, but it has a bug — the loop skips the last element. Find and fix it.',
    starterCode: 'function solve(nums) {\n  let total = 0;\n  for (let i = 0; i < nums.length - 1; i++) {\n    total += nums[i];\n  }\n  return total;\n}',
    testCases: [
      { args: [[1, 2, 3, 4]], expected: 10 },
      { args: [[5, 5, 5]], expected: 15 },
      { args: [[]], expected: 0 }
    ]
  },
  {
    id: 'debug-off-by-one',
    title: 'Debug: Find Max',
    difficulty: 'medium',
    type: 'debug',
    description: 'This `function solve(nums)` should return the largest number in the array, but it throws or returns the wrong value for some inputs (check the initial value and loop bounds). Fix it.',
    starterCode: 'function solve(nums) {\n  let max = 0;\n  for (let i = 1; i <= nums.length; i++) {\n    if (nums[i] > max) max = nums[i];\n  }\n  return max;\n}',
    testCases: [
      { args: [[3, 7, 2]], expected: 7 },
      { args: [[-5, -2, -9]], expected: -2 },
      { args: [[100]], expected: 100 }
    ]
  }
];

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Executes untrusted candidate code inside a locked-down VM context with a
 * timeout, then runs it against each hidden test case.
 */
function runSubmission(problemId, code) {
  const problem = PROBLEMS.find(p => p.id === problemId);
  if (!problem) throw new Error('Unknown problem id');

  const results = [];
  let passed = 0;

  for (const testCase of problem.testCases) {
    const sandbox = {};
    vm.createContext(sandbox);
    let output;
    let error = null;
    try {
      const script = new vm.Script(`${code}\n;solve(...${JSON.stringify(testCase.args)});`);
      output = script.runInContext(sandbox, { timeout: 1000 });
    } catch (err) {
      error = err.message;
    }
    const pass = error ? false : deepEqual(output, testCase.expected);
    if (pass) passed++;
    results.push({
      args: testCase.args,
      expected: testCase.expected,
      actual: error ? null : output,
      error,
      pass
    });
  }

  const score = Math.round((passed / problem.testCases.length) * 100);
  return {
    problemId,
    passed,
    total: problem.testCases.length,
    score,
    results
  };
}

function listProblems() {
  return PROBLEMS.map(({ id, title, difficulty, type, description, starterCode }) => ({
    id, title, difficulty, type, description, starterCode
  }));
}

module.exports = { runSubmission, listProblems, PROBLEMS };
