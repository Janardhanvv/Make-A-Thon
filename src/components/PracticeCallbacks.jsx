import { useState } from 'react'
import { callbackItems, callbackOwners, callbackWindows } from '../callbacks.js'

const status = {
  requested: 'Awaiting acknowledgement',
  acknowledged: 'Acknowledged by coordinator',
  completed: 'Demo call completed',
}

function Assignment({ id, update }) {
  function acknowledge(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    update({
      type: 'callback', step: 'acknowledge', id,
      owner: fields.get('owner'), windowId: fields.get('window'),
    })
  }
  return (
    <form className="handoff-form" onSubmit={acknowledge}>
      <label>Who owns this callback?
        <select name="owner" defaultValue="coordinator">
          {Object.entries(callbackOwners).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </label>
      <label>Demo call window
        <select name="window" defaultValue="morning">
          {Object.entries(callbackWindows).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      </label>
      <button className="primary" type="submit">Acknowledge request</button>
    </form>
  )
}

function RequestStatus({ entry, coordinator, id, update }) {
  return (
    <>
      <p role="status"><strong>{status[entry.stage]}</strong></p>
      {entry.stage === 'requested' ? (
        <p className="muted">Your care team received this request. They'll tell you who will call and when.</p>
      ) : (
        <p className="muted">Assigned to {callbackOwners[entry.owner]} · {callbackWindows[entry.windowId]}</p>
      )}
      {coordinator && entry.stage === 'requested' && <Assignment id={id} update={update} />}
      {coordinator && entry.stage === 'acknowledged' &&
        <button className="primary" onClick={() => update({ type: 'callback', step: 'complete', id })}>Mark demo call completed</button>}
    </>
  )
}

export default function PracticeCallbacks({ data, callbacks = {}, update, itemId }) {
  const [coordinator, setCoordinator] = useState(false)
  const [selection, setSelection] = useState('')
  const items = callbackItems(data.inbox)
  const request = id => update({ type: 'callback', step: 'request', id })

  if (itemId) {
    if (!items.some(item => item.id === itemId)) return null
    const entry = callbacks[itemId]
    return (
      <section aria-label="Practice callback">
        {entry ? <RequestStatus entry={entry} id={itemId} coordinator={false} update={update} /> :
          <button className="ghost" onClick={() => request(itemId)}>Request a callback</button>}
      </section>
    )
  }

  const pending = items.filter(item => !callbacks[item.id])
  const selected = pending.some(item => item.id === selection) ? selection : pending[0]?.id
  const requests = items.filter(item => callbacks[item.id])
  return (
    <section aria-label="Practice callback queue">
      <h2>{coordinator ? 'Coordinator view' : 'My callbacks'}</h2>
      <button className="link" onClick={() => setCoordinator(!coordinator)}>
        {coordinator ? 'Return to patient view' : 'Try coordinator view'}
      </button>
      {!coordinator && pending.length > 0 && (
        <form className="card handoff-form" onSubmit={event => { event.preventDefault(); request(selected) }}>
          <label>Which update would you like to discuss?
            <select value={selected} onChange={event => setSelection(event.target.value)}>
              {pending.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          <button className="primary" type="submit">Request a callback</button>
        </form>
      )}
      {requests.length === 0 && <p className="muted">No callback requests yet.</p>}
      {requests.map(item => (
        <article className="card" key={item.id}>
          <strong>{item.title}</strong><p className="muted">{item.source} · {item.date}</p>
          <RequestStatus coordinator={coordinator} id={item.id} entry={callbacks[item.id]} update={update} />
        </article>
      ))}
    </section>
  )
}
