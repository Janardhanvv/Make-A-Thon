import { useState } from 'react'

export default function ItemDetail({ item, explain, onBack }) {
  const [showPlain, setShowPlain] = useState(explain)

  return (
    <main className="screen">
      <button className="back" onClick={onBack}>‹ Back</button>
      <p className="muted">{item.source} · {item.date}</p>
      <h1 className="page-title">{item.title}</h1>

      <section className="card">
        <p className="label">Report</p>
        <pre className="original">{item.original}</pre>
      </section>

      {item.plain && (showPlain ? (
        <section className="card soft">
          <p className="label">In plain language (AI draft, optional)</p>
          <p>{item.plain}</p>
          <button className="link" onClick={() => setShowPlain(false)}>Hide explanation</button>
        </section>
      ) : (
        <button className="ghost wide" onClick={() => setShowPlain(true)}>Explain in plain language</button>
      ))}

      {item.ask && (
        <section className="card">
          <p className="label">Questions you might ask your doctor</p>
          <ul>{item.ask.map(q => <li key={q}>{q}</li>)}</ul>
        </section>
      )}
    </main>
  )
}
