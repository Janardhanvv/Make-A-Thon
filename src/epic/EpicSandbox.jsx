import { useEffect, useId, useRef, useState } from 'react'
import { beginSignIn, configFor, finishSignIn, forgetSignIn, isEpicCallback, loadReports } from './sandbox.js'
import './epic.css'

const SAMPLE = [
  { id: 'example-01', title: 'Kidney ultrasound', category: 'Diagnostic imaging', date: '2026-11-19', status: 'final' },
  { id: 'example-02', title: 'Basic metabolic panel', category: 'Laboratory', date: '2026-11-21', status: 'preliminary' },
]

function readableDate(value) {
  if (!value) return 'Date unavailable'
  // Preserve the source calendar day, even when the browser has a different timezone.
  const match = /^(\d{4}-\d{2}-\d{2})(?:T|$)/.exec(value)
  if (!match) return value
  const date = new Date(match[1] + 'T12:00:00Z')
  if (Number.isNaN(date.valueOf())) return value
  return date.toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
}

function ReportCard({ report, index, source }) {
  const [revealed, reveal] = useState(false)
  const [marked, mark] = useState(false)
  const [question, setQuestion] = useState('')
  const inputId = useId()
  return <article className="card epic-report">
    <strong>{revealed ? report.title : 'Report ' + (index + 1)}</strong>
    <p className="muted">{source} · {readableDate(report.date)}</p>
    {revealed && <dl>
      <dt>Category</dt><dd>{report.category}</dd>
      <dt>Report status</dt><dd>{report.status}</dd>
    </dl>}
    <button type="button" className="link" aria-expanded={revealed} onClick={() => reveal(!revealed)}>
      {revealed ? 'Hide report label' : 'Show report label'}
    </button>
    <label className="toggle">
      <input type="checkbox" checked={marked} onChange={event => mark(event.target.checked)} />
      Discuss at my next visit
    </label>
    {marked && <div className="epic-question">
      <label htmlFor={inputId}>My question for the visit</label>
      <textarea id={inputId} rows={2} maxLength={240} placeholder="What should I ask about this report?"
        value={question} onChange={event => setQuestion(event.target.value)} />
    </div>}
  </article>
}

function scrubCallback() {
  const page = new URL(window.location.href)
  for (const name of ['code', 'state', 'error', 'error_description', 'error_uri', 'iss', 'session_state']) {
    page.searchParams.delete(name)
  }
  window.history.replaceState(window.history.state, '', page)
}

function getConfig() {
  return configFor(import.meta.env.VITE_EPIC_CLIENT_ID, import.meta.env.VITE_EPIC_REDIRECT_URI, window.location.href)
}

export default function EpicSandbox({ onClose }) {
  const [phase, setPhase] = useState(() => isEpicCallback(window.location.search) ? 'returning' : 'start')
  const [session, setSession] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const exchange = useRef(null)
  const activeSearch = useRef(null)
  const mounted = useRef(true)
  const example = phase === 'sample'

  useEffect(() => {
    mounted.current = true
    let listening = true
    if (!exchange.current && isEpicCallback(window.location.search)) {
      const callbackUrl = window.location.href
      scrubCallback()
      exchange.current = Promise.resolve().then(() => finishSignIn(getConfig(), callbackUrl, window.sessionStorage))
    }
    exchange.current?.then(data => {
      if (listening) { setSession(data); setPhase('connected') }
    }).catch(err => {
      if (listening) { setError(err.message || 'Epic sign-in could not finish.'); setPhase('start') }
    })
    return () => {
      listening = false
      mounted.current = false
      activeSearch.current?.abort()
    }
  }, [])

  async function connect() {
    setBusy(true)
    setError('')
    try {
      const url = await beginSignIn(getConfig(), window.sessionStorage)
      if (mounted.current) window.location.assign(url)
    } catch (err) {
      setError(err.message || 'Could not start the connection. Enable browser session storage and try again.')
      setBusy(false)
    }
  }

  async function showList() {
    setError('')
    if (example) { setResult({ reports: SAMPLE, partial: false }); return }
    const controller = new AbortController()
    activeSearch.current = controller
    setBusy(true)
    try {
      const data = await loadReports(session, { signal: controller.signal })
      if (!controller.signal.aborted) setResult(data)
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message || 'Could not reach the Epic sandbox. Try again.')
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  function reset() {
    activeSearch.current?.abort()
    exchange.current = null
    setSession(null)
    setResult(null)
    setError('')
    setPhase('start')
    setBusy(false)
    try { forgetSignIn(window.sessionStorage) } catch { /* Browser storage can be unavailable. */ }
  }

  const source = example ? 'Local example' : 'Epic sandbox'
  return <div className="epic-screen">
    {onClose && <button type="button" className="back" onClick={() => { reset(); onClose() }}>‹ Back to Settings</button>}
    <h1 className="page-title">Epic test reports</h1>
    {phase === 'returning' && <p role="status">Finishing test-account sign-in…</p>}
    {phase === 'start' && <section className="card">
      <strong>Connect a test account</strong>
      <p>Use an Epic sandbox MyChart account to view its report list. You choose when to see each label.</p>
      <div className="actions">
        {import.meta.env.VITE_EPIC_CLIENT_ID?.trim() ?
          <button type="button" className="primary" disabled={busy} onClick={connect}>Connect Epic sandbox</button> :
          <p className="muted">Epic sign-in is available once the team adds its sandbox client ID.</p>}
        <button type="button" className="ghost" disabled={busy}
          onClick={() => { setError(''); setPhase('sample') }}>Try local example</button>
      </div>
    </section>}
    {(phase === 'connected' || example) && <>
      <section className="card soft">
        <strong>{example ? 'Local example · fictional reports' : 'Connected to Epic sandbox'}</strong>
        <p>{example ? 'These two example reports are built into Waypoint.' : 'Waypoint can read the reports available to this test account.'}</p>
        <p className="muted">Report labels start hidden. Your visit questions stay on this screen until you leave or disconnect.</p>
      </section>
      {!result && <button type="button" className="primary" disabled={busy} onClick={showList}>
        {busy ? 'Loading reports…' : 'Show available reports'}
      </button>}
      {result && <>
        <h2>Available reports</h2>
        {result.partial && <p className="epic-feedback" role="status">This list may be incomplete. Epic returned only part of the search.</p>}
        {result.reports.length === 0 && <p>{result.partial ? 'No reports could be displayed from these pages.' : 'No reports were returned for this account.'}</p>}
        {result.reports.length > 0 && <p className="muted">Report status describes the document’s stage, such as preliminary or final. It does not tell you what was found or whether a clinician has reviewed it.</p>}
        {result.reports.map((report, index) => <ReportCard key={report.id} report={report} index={index} source={source} />)}
        {result.partial && <button type="button" className="ghost" disabled={busy} onClick={showList}>{busy ? 'Refreshing…' : 'Retry report search'}</button>}
        <button type="button" className="link" onClick={() => {
          activeSearch.current?.abort(); setBusy(false); setResult(null); setError('')
        }}>Close list and clear visit questions</button>
      </>}
      <div><button type="button" className="ghost" onClick={reset}>{example ? 'Exit local example' : 'Disconnect'}</button></div>
    </>}
    {error && <p className="epic-feedback" role="alert">{error}</p>}
  </div>
}
