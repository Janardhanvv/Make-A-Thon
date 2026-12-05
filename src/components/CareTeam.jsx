export default function CareTeam({ data }) {
  const m = data.careManager
  return (
    <div>
      <h1 className="page-title">Your care team</h1>

      <section className="card hero">
        <span className="eyebrow">Your one point of contact</span>
        <div className="person">
          <div className="avatar">{m.name[0]}</div>
          <div>
            <strong>{m.name}</strong>
            <p className="sub">{m.role}</p>
          </div>
        </div>
        <p>{m.note}</p>
        <div className="actions">
          <a className="light" href={`tel:${m.phone}`}>Call</a>
          <button className="light">Message</button>
        </div>
      </section>

      <h2>Calls to expect</h2>
      {data.expectedCalls.map(c => (
        <div key={c.who} className="card">
          <div className="row-between"><strong>{c.who}</strong><span className="tag next">{c.when}</span></div>
          <p>{c.why}</p>
          <p className="muted">Will call from {c.from}</p>
        </div>
      ))}
    </div>
  )
}
