import PracticeCallbacks from './PracticeCallbacks.jsx'
import { itemMode, practiceItem } from '../demoState.js'

export default function Inbox({ data, state, update, onOpen, onPlan }) {
  const modeLabel = id => data.modes.find(m => m.id === id).short
  const inbox = data.inbox.map(item => practiceItem(state, item))
  const waiting = inbox.filter(item => item.kind === 'result' && !state.opened[item.id] &&
    !['show', 'quiet'].includes(itemMode(state, item))).length
  const upcoming = inbox.filter(item => item.kind === 'upcoming').length
  return (
    <div>
      <p className="hello">Good to see you, {data.patient.name}</p>
      <h1 className="page-title">Your inbox</h1>
      <div className="summary">
        <div><b>{waiting}</b><span>waiting for you</span></div>
        <div><b>{data.expectedCalls.length}</b><span>calls to expect</span></div>
        <div><b>{upcoming}</b><span>coming up</span></div>
      </div>
      {data.groups.map(group => {
        const items = inbox.filter(item => item.group === group.id)
        if (!items.length) return null
        return (
          <section key={group.id}>
            <div className="group-head">
              <h2>{group.label}</h2>
              <span className="mode-chip">Usually · {modeLabel(state.settings[group.id].mode)}</span>
            </div>
            {items.map(item => (
              <Item key={item.id} item={item} data={data} state={state} update={update}
                onOpen={() => onOpen(item.id)} onPlan={onPlan} />
            ))}
          </section>
        )
      })}
    </div>
  )
}

function Item({ item, data, state, update, onOpen, onPlan }) {
  const mode = itemMode(state, item)
  const { person, careManager, modes } = data
  const override = state.itemModes[item.id]
  const change = choice => update({ type: 'item-choice', id: item.id, mode: choice })
  const hasCallback = Boolean(state.callbacks[item.id])
  const offerCallback = item.kind === 'result' && mode === 'doctor' && !state.opened[item.id]
  const callback = (hasCallback || offerCallback) &&
    <PracticeCallbacks data={data} callbacks={state.callbacks} update={update} itemId={item.id} />
  if (item.kind === 'upcoming') {
    return (
      <div className="card stack">
        <span className="tag next">Coming up · {item.date}</span>
        <strong>{item.title}</strong>
        <p className="muted">{item.reason}</p>
        <p className="label">How would you like to open this result?</p>
        <div className="chips" role="group" aria-label={'Choice for ' + item.title}>
          {modes.map(m => (
            <button key={m.id} aria-pressed={mode === m.id}
              className={'chip ' + (mode === m.id ? 'on' : '')} onClick={() => change(m.id)}>{m.short}</button>
          ))}
        </div>
        {item.sampleResult && <button type="button" className="ghost"
          onClick={() => update({ type: 'sample-arrival', id: item.id })}>Simulate result arrival</button>}
        {override && <button type="button" className="link" onClick={() => change(null)}>Use my usual choice</button>}
        {callback}
      </div>
    )
  }

  if (item.kind === 'call') {
    return (
      <div className="card">
        <div className="row-between"><strong>{item.title}</strong><span className="muted">{item.date}</span></div>
        <p>{item.reason}</p>
        <button className="ghost" onClick={() => onPlan(item, careManager.name, item.reason)}>Plan a callback</button>
        {callback}
      </div>
    )
  }

  if (state.opened[item.id] || mode === 'show' || mode === 'quiet') {
    const openButton = (
      <button className={hasCallback ? 'callback-report-link' : 'card row'} onClick={onOpen}>
        <span><strong>{item.title}</strong><span className="muted report-source">{item.source} · {item.date}</span></span>
        <span className="chev" aria-hidden="true">›</span>
      </button>
    )
    return hasCallback ? <div className="card">{openButton}{callback}</div> : openButton
  }

  return (
    <div className="card sealed">
      <div className="row-between">
        <span className="tag wait">New · {item.source}</span>
        <span className="muted">{item.date}</span>
      </div>
      <strong>{item.title}</strong>
      {mode === 'hold' && <p className="muted">Your report is covered until you’re ready.</p>}
      {mode === 'together' && (
        <>
          <p className="muted">You chose to read this with {person.name}.</p>
          <button className="ghost" onClick={() => onPlan(item, person.name, 'Arrange a time to read ' + item.title + ' together.')}>
            Plan a time together
          </button>
        </>
      )}
      {mode === 'doctor' && (
        <>
          <p className="muted">You chose to talk with your doctor before reading this.</p>
          {!hasCallback && <p className="muted">{item.doctorCall || 'A call time has not been recorded.'}</p>}
        </>
      )}
      {callback}
      <button className="primary" onClick={onOpen}>Open report now</button>
    </div>
  )
}
