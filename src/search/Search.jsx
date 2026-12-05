import { useRef, useState } from 'react'
import { publicSearchUrl, searchWithSuggestion, searchEndpoint } from './medline.js'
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
  const inline = Boolean(searchEndpoint(window.location.hostname, import.meta.env.DEV))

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
      const { results: found, suggestion: spelling } = await searchWithSuggestion(words)
      if (request !== latest.current) return // a newer search replaced this one
      setResults(found)
      setSuggestion(spelling)
      const nothing = spelling ? 'Nothing found for that spelling.' : 'Nothing found. Try a different word.'
      setStatus(found.length ? `${found.length} topic${found.length === 1 ? '' : 's'} found for “${words}”.` : nothing)
    } catch {
      if (request === latest.current) setStatus('Inline search is unavailable. You can continue your search on MedlinePlus.')
    }
  }

  const shown = personalize && data
    ? tailor(results, searched, buildContext({ data, settings, opened }))
    : results

  return (
    <div>
      <h1 className="page-title">Health topic search</h1>
      <p className="muted" id="search-help">Search the National Library of Medicine’s MedlinePlus using a general health term. Only enter words you want to send to the search service.</p>
      <form className="search-form" role="search" onSubmit={inline ? onSubmit : undefined}
        action={inline ? undefined : 'https://connect.medlineplus.gov/application'} method="get"
        target={inline ? undefined : '_blank'} rel="noopener noreferrer">
        <input
          type="search"
          aria-label="Health topic"
          aria-describedby="search-help"
          name="mainSearchCriteria.v.dn"
          placeholder="e.g. X-ray"
          autoComplete="off"
          required
          maxLength={100}
          value={term}
          onChange={e => setTerm(e.target.value)}
        />
        <button className="primary" disabled={!term.trim()}>{inline ? 'Search topics' : 'Search MedlinePlus ↗'}</button>
      </form>
      {inline && data && <label className="search-personal">
        <input type="checkbox" checked={personalize} onChange={e => setPersonalize(e.target.checked)} />
        Sort using my app information (stays on this device)
      </label>}
      <p className="muted" role="status">{inline ? status : 'Results open on MedlinePlus in a new tab.'}</p>
      {suggestion && (
        <p className="search-suggestion">
          Did you mean{' '}
          <button type="button" className="search-fix" onClick={acceptSuggestion}>{suggestion}</button>?
        </p>
      )}
      {shown.map(r => <ResultCard key={r.url} result={r} />)}
      {inline && searched && status !== 'Searching…' && <p><a href={publicSearchUrl(searched)} target="_blank" rel="noopener noreferrer">Search MedlinePlus for “{searched}” ↗</a></p>}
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
      <p><a href="https://medlineplus.gov/healthtopics.html" target="_blank" rel="noopener noreferrer">Browse health topics A–Z ↗</a></p>
      <p className="muted">For general health information. Your care team can explain what a result means for you.</p>
    </div>
  )
}
