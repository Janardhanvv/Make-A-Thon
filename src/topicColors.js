import { useEffect, useState } from 'react'

// Each topic gets its own color so patients can tell them apart at a glance.
// Colors mark *which topic*, never whether a result is good or bad.
export const SWATCHES = ['#6b8fc7', '#4f9a94', '#c99a4b', '#8a9a5b', '#9a7fb8', '#c47c95', '#8a94a3']
const KEY = 'waypoint-topic-colors'
const EVENT = 'waypoint-topic-colors'

function read() {
  try { return JSON.parse(window.localStorage.getItem(KEY)) || {} } catch { return {} }
}

export function colorFor(group, saved) {
  return saved[group.id] || group.color || SWATCHES[6]
}

export function resetTopicColors() {
  try { window.localStorage.removeItem(KEY) } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event(EVENT))
}

export function useTopicColors() {
  const [saved, setSaved] = useState(read)
  useEffect(() => {
    const sync = () => setSaved(read())
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync) }
  }, [])
  function setColor(id, color) {
    const next = { ...read(), [id]: color }
    try { window.localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* keep in memory */ }
    setSaved(next)
    window.dispatchEvent(new Event(EVENT))
  }
  return [saved, setColor]
}
