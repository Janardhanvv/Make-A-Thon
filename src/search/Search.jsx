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
  const [suggestion, setSuggestion] = useState('')
  const latest = useRef(0)

  function onSubmit(event) {
    event.preventDefault()
    if (term.trim()) run(term.trim())
  }

  // The patient decides: a suggested spelling is only searched if they tap it.
  function acceptSuggestion() {
    setTerm(suggestion)
    run(suggestion)
  }

  async function run(words) {
    const request = ++latest.current
    setResults([])
    setSuggestion('')
    setSearched(words)
    setStatus('Searching…')
    try {
      const { results: found, suggestion: spelling } = await search(words)
      if (request !== latest.current) return // a newer search replaced this one
      setResults(found)
      setSuggestion(spelling)
      const nothing = spelling ? 'Nothing found for that spelling.' : 'Nothing found. Try a different word.'
      setStatus(found.length ? '' : nothing)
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
      {suggestion && (
        <p className="search-suggestion">
          Did you mean{' '}
          <button type="button" className="search-fix" onClick={acceptSuggestion}>{suggestion}</button>?
        </p>
      )}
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
