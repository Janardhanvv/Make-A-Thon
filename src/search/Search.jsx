import { useRef, useState } from 'react'
import { search } from './medline.js'
import './search.css'

export default function Search() {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const latest = useRef(0)

  async function onSubmit(event) {
    event.preventDefault()
    if (!term.trim()) return
    const request = ++latest.current
    setResults([])
    setStatus('Searching…')
    try {
      const found = await search(term.trim())
      if (request !== latest.current) return // a newer search replaced this one
      setResults(found)
      setStatus(found.length ? '' : 'Nothing found. Try a different word.')
    } catch {
      if (request === latest.current) setStatus('Health information is unavailable right now. Try again.')
    }
  }

  return (
    <div>
      <h1 className="page-title">Search</h1>
      <form className="search-form" role="search" onSubmit={onSubmit}>
        <input
          type="search"
          aria-label="Search a condition or word from your chart"
          placeholder="e.g. kidney cancer"
          maxLength={100}
          value={term}
          onChange={e => setTerm(e.target.value)}
        />
        <button className="primary">Search</button>
      </form>
      <p className="muted" role="status">{status}</p>
      {results.map(r => (
        <a key={r.url} className="card search-result" href={r.url} target="_blank" rel="noopener noreferrer">
          <strong>{r.title}</strong>
          <p className="muted">{r.summary}</p>
        </a>
      ))}
      <p className="muted">Information from MedlinePlus, National Library of Medicine. Not medical advice.</p>
    </div>
  )
}
