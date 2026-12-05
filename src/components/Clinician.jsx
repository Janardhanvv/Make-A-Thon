export default function Clinician({ data, onSignOff }) {
  const doctor = 'Dr. Patel'

  return (
    <main className="screen clinician">
      <span className="eyebrow">Clinician review</span>
      <h1 className="page-title">{data.pendingReview.length} result(s) to review</h1>

      {data.pendingReview.length === 0 && (
        <div className="card soft">All caught up. The patient can now see the reviewed explanation.</div>
      )}

      {data.pendingReview.map(item => {
        const r = data.results[item.resultId]
        return (
          <div key={item.resultId} className="card">
            <strong>{r.title}</strong>
            <p className="muted">Patient: {data.patient.name}</p>

            <p className="label">Report</p>
            <pre className="original">{item.draftOriginal}</pre>

            <p className="label">Draft patient explanation</p>
            <ul className="plain">{item.draftPlain.map((p, i) => <li key={i}>{p}</li>)}</ul>

            <button className="primary wide" onClick={() => onSignOff(item.resultId, doctor)}>
              Approve and send to patient
            </button>
          </div>
        )
      })}
    </main>
  )
}
