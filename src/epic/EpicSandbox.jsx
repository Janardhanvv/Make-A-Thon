import { useEffect, useRef, useState } from 'react'
import { beginSignIn, configFor, finishSignIn, forgetSignIn, isEpicCallback, loadReports } from './sandbox.js'
import './epic.css'

function readableDate(value) {
  if (!value) return 'Date unavailable'
  // Preserve the source calendar day, even when the browser has a different timezone.
  const match = /^(\d{4}-\d{2}-\d{2})(?:T|$)/.exec(value)
  if (!match) return value
  const date = new Date(match[1] + 'T12:00:00Z')
  if (Number.isNaN(date.valueOf())) return value
  return date.toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
}

function scrubCallback() {
  const page = new URL(window.location.href)
  for (const name of ['code', 'state', 'error', 'error_description', 'error_uri', 'iss', 'session_state']) {
    page.searchParams.delete(name)
  }
  window.history.replaceState(window.history.state, '', page)
}

const clientId = import.meta.env.VITE_EPIC_CLIENT_ID?.trim()

function getConfig() {
  return configFor(clientId, import.meta.env.VITE_EPIC_REDIRECT_URI, window.location.href)
}

const IMPORT_KEY = 'waypoint-epic-imported'

export function readImported() {
  try { return JSON.parse(window.localStorage.getItem(IMPORT_KEY)) || [] } catch { return [] }
}

function saveImported(reports) {
  try { window.localStorage.setItem(IMPORT_KEY, JSON.stringify(reports)) } catch { /* this tab only */ }
}

export function clearImported() {
  try { window.localStorage.removeItem(IMPORT_KEY) } catch { /* ignore */ }
}

// Epic results: sign in, see the report list, import all or some, continue.
export default function EpicSandbox({ onClose, closeLabel = 'Continue', autoStart = false, onConnected }) {
  const returning = isEpicCallback(window.location.search)
  const [phase, setPhase] = useState(returning ? 'returning' : autoStart ? 'redirecting' : 'start')
  const [session, setSession] = useState(null)
  const [reports, setReports] = useState(null)
  const [selected, setSelected] = useState(() => new Set())
  const [imported, setImported] = useState(() => readImported().map(r => r.id))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const exchange = useRef(null)

  useEffect(() => {
    if (autoStart && !returning && clientId) connect()
    let listening = true
    if (!exchange.current && returning) {
      const callbackUrl = window.location.href
      scrubCallback()
      exchange.current = Promise.resolve().then(() => finishSignIn(getConfig(), callbackUrl, window.sessionStorage))
    }
    exchange.current?.then(async data => {
      if (!listening) return
      setSession(data); setPhase('connected'); onConnected?.()
      // Load the list right away so there is no extra step
      try {
        const found = await loadReports(data)
        if (listening) setReports(found.reports)
      } catch (err) {
        if (listening) setError(err.message || 'Could not load your Epic results. Try again.')
      }
    }).catch(err => {
      if (listening) { setError(err.message || 'Epic sign-in could not finish.'); setPhase('start') }
    })
    return () => { listening = false }
  }, [])

  async function connect() {
    setBusy(true); setError('')
    try {
      window.location.assign(await beginSignIn(getConfig(), window.sessionStorage))
    } catch (err) {
      setError(err.message || 'Could not start Epic sign-in.'); setBusy(false); setPhase('start')
    }
  }

  function importReports(list) {
    const merged = [...readImported().filter(r => !list.some(n => n.id === r.id)), ...list]
    saveImported(merged)
    setImported(merged.map(r => r.id))
    setSelected(new Set())
  }

  function disconnect() {
    try { forgetSignIn(window.sessionStorage) } catch { /* ignore */ }
    setSession(null); setReports(null); setSelected(new Set()); setPhase('start')
  }

  const toggle = id => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })

  return <div className="epic-screen">
    <h1 className="page-title">Epic results</h1>
    {phase === 'redirecting' && <p className="muted">Opening Epic sign-in…</p>}
    {phase === 'returning' && <p className="muted">Signing you in…</p>}
    {phase === 'start' && (clientId
      ? <button type="button" className="primary wide" disabled={busy} onClick={connect}>Sign in with Epic MyChart</button>
      : <p className="muted">Epic sign-in appears once the team adds its client ID.</p>)}

    {phase === 'connected' && !reports && !error && <p className="muted">Loading your results…</p>}
    {phase === 'connected' && reports && <>
      {reports.length === 0 && <p className="muted">No results found in Epic.</p>}
      {reports.map(r => (
        <label key={r.id} className={'card epic-pick' + (imported.includes(r.id) ? ' done' : '')}>
          <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
          <span>
            <strong>{r.title}</strong>
            <span className="muted">{r.category} · {readableDate(r.date)}{imported.includes(r.id) ? ' · Imported' : ''}</span>
          </span>
        </label>
      ))}
      {reports.length > 0 && <div className="actions">
        <button type="button" className="primary" onClick={() => importReports(reports)}>Import all</button>
        <button type="button" className="ghost" disabled={!selected.size}
          onClick={() => importReports(reports.filter(r => selected.has(r.id)))}>
          Import selected{selected.size ? ' (' + selected.size + ')' : ''}
        </button>
        <button type="button" className="ghost" onClick={disconnect}>Disconnect</button>
      </div>}
    </>}

    {error && <p className="epic-feedback" role="alert">{error}</p>}
    {onClose && <button type="button" className="primary wide epic-continue" onClick={onClose}>{closeLabel}</button>}
  </div>
}
