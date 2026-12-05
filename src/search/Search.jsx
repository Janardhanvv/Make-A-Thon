import { useRef, useState } from 'react'
import { search } from './medline.js'
import { buildContext, tailor } from './context.js'
import ResultCard from './ResultCard.jsx'
import './search.css'

// Other trusted sites. We only link to their own search pages, passing the typed
// words and nothing from the app.
const MORE_SOURCES = [
  { name: 'Mayo Clinic', url: 'https://www.mayoclinic.org/search/search-results?q=' },
  { name: 'National Cancer Institute (cancer topics)', url: 'https://www.cancer.gov/search/results?swKeyword=' },
]

export default function Search({ data, settings, opened }) {
  const [personalize, setPersonalize] = useState(true)
  const [term, setTerm] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const [searched, setSearched] = useState('')
  const latest = useRef(0)

  async function onSubmit(event) {
    event.preventDefault()
    if (!term.trim()) return
    const request = ++latest.current
    setResults([])
    setSearched(term.trim())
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

  const shown = personalize && data
    ? tailor(results, searched, buildContext({ data, settings, opened }))
    : results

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
      <label className="search-personal">
        <input type="checkbox" checked={personalize} onChange={e => setPersonalize(e.target.checked)} />
        Sort using my app information (stays on this device)
      </label>
      <p className="muted" role="status">{status}</p>
      {shown.map(r => <ResultCard key={r.url} result={r} />)}
      {searched && (
        <div className="card">
          <p className="label">Search other trusted sites</p>
          {MORE_SOURCES.map(source => (
            <a key={source.name} className="search-more" href={source.url + encodeURIComponent(searched)}
              target="_blank" rel="noopener noreferrer">
              {source.name} ›
            </a>
          ))}
        </div>
      )}
      <p className="muted">Information from MedlinePlus, National Library of Medicine. Not medical advice.</p>
    </div>
  )
}
