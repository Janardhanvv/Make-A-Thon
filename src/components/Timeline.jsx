const STATUS = {
  done: { label: 'Done', cls: 'ok' },
  waiting: { label: 'Waiting', cls: 'wait' },
  upcoming: { label: 'Upcoming', cls: 'next' },
}

export default function Timeline({ data, onOpenResult }) {
  return (
    <div>
      <h1 className="page-title">Your journey</h1>
      <ol className="timeline">
        {data.timeline.map(step => {
          const s = STATUS[step.status]
          return (
            <li key={step.id} className={`step ${step.status}`}>
              <span className="node" />
              <div className="card">
                <div className="step-head">
                  <span className="muted">{step.date} · {step.team}</span>
                  <span className={`tag ${s.cls}`}>{s.label}</span>
                </div>
                <strong>{step.title}</strong>
                <p>{step.summary}</p>
                {step.resultId && (
                  <button className="link" onClick={() => onOpenResult(step.resultId)}>
                    See result explained ›
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
