// The local AI. Each folder in ai/tasks is one task:
//   task.js        { model, minConfidence, format(prediction, input) }
//   examples.json  { label: [example text, ...] }
// Call it with run('task-name', text).
const fs = require('node:fs');
const path = require('node:path');

// Add other kinds of model here. Each needs train(examples) -> { predict(text) }.
const MODELS = {
  'naive-bayes': require('./models/naive-bayes'),
};

const TASKS_DIR = path.join(__dirname, 'tasks');
const loaded = new Map();

function listTasks() {
  return fs.readdirSync(TASKS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

function load(name) {
  if (!loaded.has(name)) {
    if (!listTasks().includes(name)) throw new Error(`Unknown AI task: ${name}`);
    const dir = path.join(TASKS_DIR, name);
    const task = require(path.join(dir, 'task.js'));
    const examples = require(path.join(dir, 'examples.json'));
    loaded.set(name, { task, model: MODELS[task.model].train(examples) });
  }
  return loaded.get(name);
}

function run(name, input) {
  const { task, model } = load(name);
  const prediction = model.predict(input);
  if (prediction.confidence < task.minConfidence) prediction.label = null;
  return task.format(prediction, input);
}

module.exports = { run, listTasks };
