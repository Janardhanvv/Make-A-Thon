import { useState } from 'react'
import { simplify } from './simplify.js'
import { highlightLink, shownSentence } from './highlight.js'

export default function ResultCard({ result: r }) {
  const [simple, setSimple] = useState(false) // off until the patient asks
  const rewritten = simplify(r.summary, r.title)
  const canSimplify = rewritten !== r.summary

  return (
    <div className="card">
      <a className="search-result" href={highlightLink(r.url, shownSentence(r))} target="_blank" rel="noopener noreferrer">
        <strong>{r.title}</strong>
        {r.why && <p className="search-why">{r.why}</p>}
        {r.personal && <p className="search-why">{r.personal}</p>}
        <p className="muted">{simple ? rewritten : r.summary}</p>
        {r.defined === false && <p className="muted"><em>No short definition found. Open the page to read more.</em></p>}
      </a>
      <label className="search-simple">
        <input type="checkbox" checked={simple} disabled={!canSimplify} onChange={e => setSimple(e.target.checked)} />
        {canSimplify ? 'Use simpler words' : 'No simpler words available'}
      </label>
    </div>
  )
}
