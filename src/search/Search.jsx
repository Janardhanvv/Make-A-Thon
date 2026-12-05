import { useRef, useState } from 'react'
import { publicSearchUrl, search, searchEndpoint } from './medline.js'
import './search.css'

export default function Search() {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const [submittedTerm, setSubmittedTerm] = useState('')
  const latest = useRef(0)
  const inline = Boolean(searchEndpoint(window.location.hostname, import.meta.env.DEV))

  async function onSubmit(event) {
    event.preventDefault()
    const typed = term.trim()
    if (!typed) return
    setSubmittedTerm(typed)
    const request = ++latest.current
    setResults([])
    setStatus('Searching…')
    try {
      const found = await search(typed)
      if (request !== latest.current) return // a newer search replaced this one
      setResults(found)
      setStatus(found.length ? `${found.length} topic${found.length === 1 ? '' : 's'} found for “${typed}”.` : 'No matching topics. Try a different word or search the full MedlinePlus site.')
    } catch {
      if (request === latest.current) setStatus('Inline search is unavailable. You can continue your search on MedlinePlus.')
    }
  }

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
      <p className="muted" role="status">{inline ? status : 'Results open on MedlinePlus in a new tab.'}</p>
      {results.map(r => (
        <a key={r.url} className="card search-result" href={r.url} target="_blank" rel="noopener noreferrer">
          <strong>{r.title}</strong>
          {r.summary && <p className="muted">{r.summary}</p>}
        </a>
      ))}
      {inline && submittedTerm && status !== 'Searching…' && <p><a href={publicSearchUrl(submittedTerm)} target="_blank" rel="noopener noreferrer">Search MedlinePlus for “{submittedTerm}” ↗</a></p>}
      <p><a href="https://medlineplus.gov/healthtopics.html" target="_blank" rel="noopener noreferrer">Browse health topics A–Z ↗</a></p>
      <p className="muted">For general health information. Your care team can explain what a result means for you.</p>
    </div>
  )
}
