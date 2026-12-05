// The local AI. It runs in the browser: no server, downloads or API keys.
// Each task has a settings file and an examples file in ./tasks.
// Call it with run('task-name', text).
import naiveBayes from './models/naive-bayes.js'
import termMatch from './models/term-match.js'
import noticeCategory from './tasks/notice-category.js'
import noticeExamples from './tasks/notice-category.examples.js'
import conditionGroup from './tasks/condition-group.js'
import conditionExamples from './tasks/condition-group.examples.js'

// Add other kinds of model here. Each needs train(examples) -> { predict(text) }.
const MODELS = { 'naive-bayes': naiveBayes, 'term-match': termMatch }

// Add new tasks here.
const TASKS = {
  'notice-category': [noticeCategory, noticeExamples],
  'condition-group': [conditionGroup, conditionExamples],
}

const loaded = new Map()

export const listTasks = () => Object.keys(TASKS)

export function run(name, input) {
  if (!Object.hasOwn(TASKS, name)) throw new Error(`Unknown AI task: ${name}`)
  const [task, examples] = TASKS[name]
  if (!loaded.has(name)) loaded.set(name, MODELS[task.model].train(examples))
  const prediction = loaded.get(name).predict(input)
  if (prediction.confidence < task.minConfidence) prediction.label = null
  return task.format(prediction, input)
}
