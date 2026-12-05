import { useState } from 'react'

export default function ResultDetail({ result, onBack }) {
  const [showOriginal, setShowOriginal] = useState(false)
  const pending = result.status === 'pending'

  return (
    <main className="screen">
      <button className="back" onClick={onBack}>‹ Back</button>
      <span className={`tag ${pending ? 'wait' : 'ok'}`}>{pending ? 'Pending' : 'Final'}</span>
      <h1 className="page-title">{result.title}</h1>
      <p className="muted">{result.date}</p>

      <section className="card">
        <p className="label">In plain language</p>
        <ul className="plain">{result.plain.map((p, i) => <li key={i}>{p}</li>)}</ul>
      </section>

      <section className="card soft">
        <p className="label">What this means for you</p>
        <p>{result.whatItMeans}</p>
      </section>

      {result.whileYouWait && (
        <section className="card">
          <p className="label">While you wait</p>
          <ul>{result.whileYouWait.map((w, i) => <li key={i}>{w}</li>)}</ul>
        </section>
      )}

      {result.reviewedBy ? (
        <div className="verified">✓ Reviewed by {result.reviewedBy} on {result.reviewedOn}</div>
      ) : (
        <div className="verified pending">Not yet reviewed by your doctor</div>
      )}

      {!pending && (
        <>
          <button className="link" onClick={() => setShowOriginal(v => !v)}>
            {showOriginal ? 'Hide' : 'Show'} original report
          </button>
          {showOriginal && <pre className="original">{result.original}</pre>}
        </>
      )}
    </main>
  )
}
