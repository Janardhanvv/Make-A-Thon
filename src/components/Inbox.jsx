// The inbox is grouped by the patient's own priorities, never by "good" or "bad".
// How each item appears depends only on the mode the patient chose for its group.

export default function Inbox({ data, settings, opened, status, onOpen, setStatus, onChoose }) {
  const { inbox, groups, modes, person, doctor } = data
  const modeLabel = id => modes.find(m => m.id === id).short

  return (
    <div>
      <p className="hello">Good to see you, {data.patient.name}</p>
      <h1 className="page-title">Your inbox</h1>

      {/* A calm summary first, so nothing arrives as a surprise */}
      <div className="summary">
        <div><b>{inbox.filter(i => i.kind === 'result' && !opened[i.id] && !['show', 'quiet'].includes(settings[i.group].mode)).length}</b><span>waiting for you</span></div>
        <div><b>{data.expectedCalls.length}</b><span>calls to expect</span></div>
        <div><b>{inbox.filter(i => i.kind === 'upcoming').length}</b><span>coming up</span></div>
      </div>

      {groups.map(g => {
        const items = inbox.filter(i => i.group === g.id)
        if (!items.length) return null
        const mode = settings[g.id].mode
        return (
          <section key={g.id}>
            <div className="group-head">
              <h2>{g.label}</h2>
              <span className="mode-chip">{modeLabel(mode)}</span>
            </div>
            {items.map(item => (
              <Item key={item.id} item={item} mode={mode} opened={opened[item.id]} status={status[item.id]}
                person={person} doctor={doctor} modes={modes}
                onOpen={() => onOpen(item.id)}
                onStatus={text => setStatus(s => ({ ...s, [item.id]: text }))}
                onChoose={m => onChoose(g.id, m)} />
            ))}
          </section>
        )
      })}
    </div>
  )
}

function Item({ item, mode, opened, status, person, doctor, modes, onOpen, onStatus, onChoose }) {
  // A result that hasn't come back yet: patient chooses delivery now
  if (item.kind === 'upcoming') {
    return (
      <div className="card stack">
        <span className="tag next">Coming up · {item.date}</span>
        <strong>{item.title}</strong>
        <p className="muted">{item.reason}</p>
        <p className="label">When this result is ready, how should it reach you?</p>
        <div className="chips">
          {modes.filter(m => m.id !== 'quiet').map(m => (
            <button key={m.id} className={`chip ${mode === m.id ? 'on' : ''}`} onClick={() => onChoose(m.id)}>{m.short}</button>
          ))}
        </div>
      </div>
    )
  }

  // Calls show who and why, so the patient knows whether it matters
  if (item.kind === 'call') {
    return (
      <div className="card">
        <div className="row-between"><strong>📞 {item.title}</strong><span className="muted">{item.date}</span></div>
        <p>{item.reason}</p>
        {status ? <p className="ok-text">{status}</p> : (
          <div className="actions">
            <button className="ghost" onClick={() => onStatus('Calling back...')}>Call back</button>
            <button className="ghost" onClick={() => onStatus('Text sent. Maria will reply with times.')}>Reply by text</button>
          </div>
        )}
      </div>
    )
  }

  // Already opened, or set to show right away / quiet: plain card
  if (opened || mode === 'show' || mode === 'quiet') {
    return (
      <button className="card row" onClick={onOpen}>
        <div>
          <strong>{item.title}</strong>
          <p className="muted">{item.source} · {item.date}</p>
        </div>
        <span className="chev">›</span>
      </button>
    )
  }

  // Shielded: content stays covered until the patient acts
  return (
    <div className="card sealed">
      <div className="row-between">
        <span className="tag wait">New · {item.source}</span>
        <span className="muted">{item.date}</span>
      </div>
      <strong>{item.title}</strong>

      {mode === 'hold' && (
        <>
          <p className="muted">This is here whenever you're ready. Nothing in it is shown until you open it.</p>
          <button className="primary" onClick={onOpen}>Open now</button>
        </>
      )}

      {mode === 'together' && (status ? (
        <>
          <p className="ok-text">{status}</p>
          <button className="ghost" onClick={onOpen}>We're together, open it</button>
        </>
      ) : (
        <>
          <p className="muted">You chose to open results like this with {person.name}.</p>
          <div className="actions">
            <button className="primary" onClick={() => onStatus(`${person.name} was notified. Open it together when you're both ready.`)}>Let {person.name} know</button>
            <button className="ghost" onClick={onOpen}>Open alone</button>
          </div>
        </>
      ))}

      {mode === 'doctor' && (
        <>
          <p className="muted">You chose to hear results like this from your doctor first.</p>
          <p className="ok-text">{item.doctorCall || `${doctor.name}'s office will call to set a time.`}</p>
          <button className="ghost" onClick={onOpen}>Open it myself instead</button>
        </>
      )}
    </div>
  )
}
