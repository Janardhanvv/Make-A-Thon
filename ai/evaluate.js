// Scores a task on wording it was not trained on: npm run evaluate
const ai = require('./index');
const task = require('./tasks/notice-category/task');
const cases = require('../test/heldout.json');

let correct = 0;
for (const [label, text] of cases) {
  const expected = task.format({ label }).category;
  const actual = ai.run('notice-category', text).category;
  if (actual === expected) correct += 1;
  else console.log(`MISS expected ${expected}, got ${actual}: ${text}`);
}
console.log(`${correct}/${cases.length} correct`);
