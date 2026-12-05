// This queue belongs only to the fictional practice chart. Persist the chart
// item ID and choices from these lists, never record contents or contact info.
export const callbackOwners = Object.freeze({
  coordinator: 'Care coordinator',
  clinician: 'Clinic clinician',
  scheduler: 'Scheduling coordinator',
})

export const callbackWindows = Object.freeze({
  morning: 'Next practice day, 9 AM–noon',
  afternoon: 'Next practice day, 1–4 PM',
})

export function callbackItems(inbox) {
  return inbox.filter(item => item.kind === 'result' || item.kind === 'call' || item.kind === 'upcoming')
}

function validAssignment(owner, windowId) {
  return Object.hasOwn(callbackOwners, owner) && Object.hasOwn(callbackWindows, windowId)
}

export function restoreCallbacks(inbox, saved) {
  const clean = {}
  for (const { id } of callbackItems(inbox)) {
    const entry = saved?.[id]
    if (entry?.stage === 'requested') clean[id] = { stage: 'requested' }
    else if (['acknowledged', 'completed'].includes(entry?.stage) && validAssignment(entry.owner, entry.windowId)) {
      clean[id] = { stage: entry.stage, owner: entry.owner, windowId: entry.windowId }
    }
  }
  return clean
}

export function changeCallbacks(callbacks = {}, action, inbox) {
  if (!callbackItems(inbox).some(item => item.id === action.id)) return callbacks
  const current = callbacks[action.id]
  if (action.step === 'request' && !current) {
    return { ...callbacks, [action.id]: { stage: 'requested' } }
  }
  if (action.step === 'acknowledge' && current?.stage === 'requested' && validAssignment(action.owner, action.windowId)) {
    return { ...callbacks, [action.id]: { stage: 'acknowledged', owner: action.owner, windowId: action.windowId } }
  }
  if (action.step === 'complete' && current?.stage === 'acknowledged') {
    return { ...callbacks, [action.id]: { ...current, stage: 'completed' } }
  }
  return callbacks
}
