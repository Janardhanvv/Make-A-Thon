import { useState } from 'react'
import PracticeCallbacks from './PracticeCallbacks.jsx'
import { itemMode, practiceItem } from '../demoState.js'

// The three summary tiles double as filters. Tap one to see only those items, tap again for everything.
const FILTERS = {
  waiting: { label: 'waiting for you' },
  calls: { label: 'calls to expect' },
  upcoming: { label: 'coming up' },
}

export default function Inbox({ data, state, update, onOpen, onPlan }) {
  const [filter, setFilter] = useState(null)
  const modeLabel = id => data.modes.find(m => m.id === id).short
  const inbox = data.inbox.map(item => practiceItem(state, item))

  const isWaiting = item => item.kind === 'result' && !state.opened[item.id] &&
    !['show', 'quiet'].includes(itemMode(state, item))
  const counts = {
    waiting: inbox.filter(isWaiting).length,
    calls: data.expectedCalls.length,
    upcoming: inbox.filter(item => item.kind === 'upcoming').length,
  }
  const matches = item =>
    !filter ||
    (filter === 'waiting' && isWaiting(item)) ||
    (filter === 'upcoming' && item.kind === 'upcoming') ||
    (filter === 'calls' && item.kind === 'call')

  return (
    <div>
      <h1 className="page-title">Your inbox</h1>
      <div className="summary" role="group" aria-label="Filter your inbox">
        {Object.entries(FILTERS).map(([id, f]) => (
          <button key={id} aria-pressed={filter === id} className={filter === id ? 'on' : ''}
            onClick={() => setFilter(filter === id ? null : id)}>
            <b>{counts[id]}</b><span>{f.label}</span>
          </button>
        ))}
      </div>

      {filter && (
        <button className="link filter-clear" onClick={() => setFilter(null)}>Show everything</button>
      )}

      {filter === 'calls' && data.expectedCalls.map(call => (
        <div key={call.who} className="card compact-card">
          <div className="row-between"><strong>{call.who}</strong><span className="tag next">{call.when}</span></div>
          <p className="muted one-line">{call.why}</p>
        </div>
      ))}

      {data.groups.map(group => {
        const items = inbox.filter(item => item.group === group.id && matches(item))
        if (!items.length) return null
        return (
          <section key={group.id}>
            <div className="group-head">
              <h2>{group.label}</h2>
              <span className="mode-chip">{modeLabel(state.settings[group.id].mode)}</span>
            </div>
            {items.map(item => (
              <Item key={item.id} item={item} data={data} state={state} update={update}
                onOpen={() => onOpen(item.id)} onPlan={onPlan} />
            ))}
          </section>
        )
      })}

      {filter && filter !== 'calls' && !inbox.some(matches) && (
        <p className="muted empty">Nothing here right now.</p>
      )}
    </div>
  )
}

function Item({ item, data, state, update, onOpen, onPlan }) {
  const [choosing, setChoosing] = useState(false)
  const mode = itemMode(state, item)
  const { person, careManager, modes } = data
  const override = state.itemModes[item.id]
  const change = choice => { update({ type: 'item-choice', id: item.id, mode: choice }); setChoosing(false) }
  const hasCallback = Boolean(state.callbacks[item.id])
  const offerCallback = item.kind === 'result' && mode === 'doctor' && !state.opened[item.id]
  const callback = (hasCallback || offerCallback) &&
    <PracticeCallbacks data={data} callbacks={state.callbacks} update={update} itemId={item.id} />
  const modeShort = modes.find(m => m.id === mode).short

  if (item.kind === 'upcoming') {
    return (
      <div className="card stack compact-card">
        <div className="row-between">
          <strong>{item.title}</strong>
          <span className="muted">{item.date.replace('Scheduled ', '')}</span>
        </div>
        {choosing ? (
          <div className="chips" role="group" aria-label={'Choice for ' + item.title}>
            {modes.map(m => (
              <button key={m.id} aria-pressed={mode === m.id}
                className={'chip ' + (mode === m.id ? 'on' : '')} onClick={() => change(m.id)}>{m.short}</button>
            ))}
            {override && <button className="link" onClick={() => change(null)}>Use my usual</button>}
          </div>
        ) : (
          <button className="pill-choice" onClick={() => setChoosing(true)}>
            Result arrives: <b>{modeShort}</b> <span className="muted">Change</span>
          </button>
        )}
        {item.sampleResult && <button type="button" className="link small"
          onClick={() => update({ type: 'sample-arrival', id: item.id })}>Simulate result arrival</button>}
        {callback}
      </div>
    )
  }

  if (item.kind === 'call') {
    return (
      <div className="card compact-card">
        <div className="row-between"><strong>{item.title}</strong><span className="muted">{item.date}</span></div>
        <p className="muted one-line">{item.reason}</p>
        <button className="ghost small" onClick={() => onPlan(item, careManager.name, item.reason)}>Plan a callback</button>
        {callback}
      </div>
    )
  }

  if (state.opened[item.id] || mode === 'show' || mode === 'quiet') {
    const openButton = (
      <button className={hasCallback ? 'callback-report-link' : 'card row compact-card'} onClick={onOpen}>
        <span><strong>{item.title}</strong><span className="muted report-source">{item.source} · {item.date}</span></span>
        <span className="chev" aria-hidden="true">›</span>
      </button>
    )
    return hasCallback ? <div className="card">{openButton}{callback}</div> : openButton
  }

  // Covered result: title, one status line, actions. Details live one tap away.
  const statusLine = {
    hold: 'Covered until you’re ready',
    together: 'Open with ' + person.name,
    doctor: item.doctorCall ? item.doctorCall.split('·').pop().trim() + ' · doctor call' : 'Doctor tells you first',
  }[mode]

  return (
    <div className="card sealed compact-card">
      <div className="row-between">
        <strong>{item.title}</strong>
        <span className="muted">{item.date}</span>
      </div>
      <span className="status-pill">🔒 {statusLine}</span>
      <div className="actions">
        {mode === 'together' && (
          <button className="ghost small" onClick={() => onPlan(item, person.name, 'Arrange a time to read ' + item.title + ' together.')}>
            Plan a time
          </button>
        )}
        <button className="ghost small" onClick={onOpen}>Open now</button>
      </div>
      {callback}
    </div>
  )
}
