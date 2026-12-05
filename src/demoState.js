import { restoreCallbacks, changeCallbacks } from './callbacks.js'

// Only the fictional practice chart uses this key. Epic sessions have their own lifecycle.
export const DEMO_KEY = 'waypoint:practice-chart:v1'

export function createDemoState(data) {
  return { settings: { ...data.settings }, itemModes: {}, opened: {}, arrived: {}, plans: [], questions: [], callbacks: {} }
}

export function readDemo(data, storage) {
  const fresh = createDemoState(data)
  const saved = JSON.parse(storage.getItem(DEMO_KEY) || 'null')
  if (!saved || typeof saved !== 'object') return fresh
  const modes = new Set(data.modes.map(mode => mode.id))
  for (const group of data.groups) {
    const value = saved.settings?.[group.id]
    if (value && modes.has(value.mode) && typeof value.explain === 'boolean') {
      fresh.settings[group.id] = { mode: value.mode, explain: value.explain }
    }
  }
  const itemIds = new Set(data.inbox.map(item => item.id))
  for (const item of data.inbox) {
    const id = item.id
    if (item.sampleResult && saved.arrived?.[id] === true) fresh.arrived[id] = true
    if (saved.opened?.[id] === true) fresh.opened[id] = true
    if (modes.has(saved.itemModes?.[id])) fresh.itemModes[id] = saved.itemModes[id]
  }
  const hasText = (obj, keys) => obj && keys.every(key => typeof obj[key] === 'string')
  if (Array.isArray(saved.plans)) {
    fresh.plans = saved.plans.filter(plan =>
      hasText(plan, ['id', 'who', 'why', 'when']) && typeof plan.done === 'boolean')
  }
  if (Array.isArray(saved.questions)) {
    fresh.questions = saved.questions.filter(q =>
      hasText(q, ['id', 'itemId', 'text', 'answer']) && itemIds.has(q.itemId))
  }
  fresh.callbacks = restoreCallbacks(data.inbox, saved.callbacks)
  return fresh
}

export function practiceItem(state, item) {
  if (item.sampleResult && state.arrived[item.id]) {
    return { ...item, ...item.sampleResult, kind: 'result' }
  }
  return item
}

export function itemMode(state, item) {
  return state.itemModes[item.id] || state.settings[item.group].mode
}

export function changeDemo(state, action, data) {
  switch (action.type) {
    case 'callback':
      return { ...state, callbacks: changeCallbacks(state.callbacks, action, data.inbox) }
    case 'group-choice':
      return { ...state, settings: { ...state.settings, [action.group]: { ...state.settings[action.group], ...action.patch } } }
    case 'item-choice': {
      const itemModes = { ...state.itemModes }
      if (action.mode) itemModes[action.id] = action.mode
      else delete itemModes[action.id]
      return { ...state, itemModes }
    }
    case 'sample-arrival': {
      if (!data.inbox.some(item => item.id === action.id && item.sampleResult)) return state
      return { ...state, arrived: { ...state.arrived, [action.id]: true } }
    }
    case 'open':
      return { ...state, opened: { ...state.opened, [action.id]: true } }
    case 'save-plan': {
      const others = state.plans.filter(p => p.id !== action.plan.id)
      return { ...state, plans: [action.plan, ...others] }
    }
    case 'toggle-plan':
      return { ...state, plans: state.plans.map(p => p.id === action.id ? { ...p, done: !p.done } : p) }
    case 'add-question':
      return { ...state, questions: [...state.questions, action.question] }
    case 'answer':
      return { ...state, questions: state.questions.map(q => q.id === action.id ? { ...q, answer: action.answer } : q) }
    case 'reset':
      return action.fresh
    default:
      return state
  }
}
