// Cloudflare Worker that passes health searches from our site to MedlinePlus,
// which does not allow direct browser requests. It forwards only the search
// word, to one fixed address, and does not store or log it.
const UPSTREAM = 'https://wsearch.nlm.nih.gov/ws/query'
const ALLOWED = ['https://yvve77.github.io', 'http://localhost:5173']

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin')
    if (!ALLOWED.includes(origin)) return new Response('Not allowed', { status: 403 })

    const headers = { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' }
    const reply = (body, status) => new Response(body, { status, headers })
    if (request.method !== 'GET') return reply('Only GET is supported', 405)

    const term = (new URL(request.url).searchParams.get('term') || '').trim()
    if (!term || term.length > 100) return reply('Send a search word of 1 to 100 characters', 400)

    try {
      const query = new URLSearchParams({ db: 'healthTopics', term, retmax: '5' })
      const response = await fetch(`${UPSTREAM}?${query}`)
      if (!response.ok) return reply('MedlinePlus is unavailable', 502)
      headers['Content-Type'] = 'text/xml; charset=utf-8'
      return reply(await response.text(), 200)
    } catch {
      return reply('MedlinePlus is unavailable', 502)
    }
  },
}
