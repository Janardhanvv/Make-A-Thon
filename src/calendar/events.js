// Turns what is already in the app into calendar entries. Only headings and
// scheduling reasons are used, never report wording.
import { callbackOwners, callbackWindows } from '../callbacks.js'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

// Reads "Scheduled Dec 12" or "Tue, Dec 8 · 4:00 PM". Returns null for wording
// such as "This week", so the app never guesses a day.
export function parseWhen(text, today = new Date()) {
  const found = String(text).match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{1,2})\b/)
  if (!found) return null
  const month = MONTHS.indexOf(found[1].toLowerCase())
  const day = Number(found[2])
  // The chart gives no year. A date more than six months back means next year.
  let date = new Date(today.getFullYear(), month, day)
  if (today - date > 183 * 86400000) date = new Date(today.getFullYear() + 1, month, day)
  if (date.getMonth() !== month) return null
  const time = String(text).match(/\b\d{1,2}:\d{2} ?[AP]M\b/i)
  return { date, time: time ? time[0] : '' }
}

export function dayKey(date) {
  return date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate()
}

export function calendarEntries(data, state, today = new Date()) {
  const dated = []
  const undated = []
  const add = (entry, when) => {
    const parsed = parseWhen(when, today)
    if (parsed) dated.push({ ...entry, ...parsed })
    else undated.push({ ...entry, when: when || 'Timing undecided' })
  }

  for (const item of data.inbox) {
    if (item.kind !== 'upcoming' || state.arrived?.[item.id]) continue
    add({ id: item.id, kind: 'appointment', title: item.title, detail: item.reason }, item.date)
  }
  for (const call of data.expectedCalls) {
    add({ id: 'call-' + call.who, kind: 'call', title: 'Call from ' + call.who, detail: call.why }, call.when)
  }
  for (const [id, callback] of Object.entries(state.callbacks || {})) {
    if (callback.stage === 'completed') continue
    const item = data.inbox.find(entry => entry.id === id)
    if (!item) continue
    const detail = callback.owner ? callbackOwners[callback.owner] + ' will call' : 'Callback requested'
    add({ id: 'callback-' + id, kind: 'call', title: 'Callback: ' + item.title, detail }, callbackWindows[callback.windowId])
  }
  for (const plan of state.plans || []) {
    if (!plan.done) add({ id: 'plan-' + plan.id, kind: 'plan', title: 'My follow-up: ' + plan.who, detail: plan.why }, plan.when)
  }

  dated.sort((a, b) => a.date - b.date)
  return { dated, undated }
}

// Cells for a month grid starting on Sunday; null marks a blank cell.
export function monthCells(year, month) {
  const blanks = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()
  return [
    ...Array(blanks).fill(null),
    ...Array.from({ length: days }, (_, i) => new Date(year, month, i + 1)),
  ]
}
