export default function Home({ data, onOpenResult }) {
  const { now, patient, results, justUpdated } = data
  const waiting = now.waitingOn.map(id => ({ id, ...results[id] }))

  return (
    <div>
      <p className="hello">Hi {patient.name}</p>

      {justUpdated && (
        <button className="card update" onClick={() => onOpenResult(justUpdated)}>
          <span className="tag ok">New result</span>
          <strong>{results[justUpdated].title}</strong>
          <span className="muted">Reviewed by {results[justUpdated].reviewedBy}. Tap to read.</span>
        </button>
      )}

      <section className="card hero">
        <span className="eyebrow">Where you are now</span>
        <h1>{now.headline}</h1>
        <p>{now.detail}</p>
      </section>

      {waiting.length > 0 && (
        <section>
          <h2>Waiting on</h2>
          {waiting.map(r => (
            <button key={r.id} className="card row" onClick={() => onOpenResult(r.id)}>
              <span className="tag wait">Pending</span>
              <span>{r.title}</span>
              <span className="chev">›</span>
            </button>
          ))}
        </section>
      )}

      <section>
        <h2>Next step</h2>
        <div className="card">
          <strong>{now.nextStep.title}</strong>
          <p className="muted">{now.nextStep.date} · {now.nextStep.location}</p>
          <p className="label">Bring</p>
          <ul>{now.nextStep.bring.map(b => <li key={b}>{b}</li>)}</ul>
        </div>
      </section>
    </div>
  )
}
