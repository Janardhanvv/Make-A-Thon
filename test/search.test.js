import assert from 'node:assert/strict'
import test from 'node:test'
import { parseResults, publicSearchUrl, search, searchEndpoint } from '../src/search/medline.js'

test('team Pages uses its hosted relay, Vite uses its local relay and other sites open MedlinePlus', () => {
  assert.equal(searchEndpoint('yvve77.github.io', false), 'https://waypoint-search.janardhanvasireddy.workers.dev/')
  assert.equal(searchEndpoint('example.github.io', false), '')
  assert.equal(searchEndpoint('example.org', false), '')
  assert.equal(searchEndpoint('localhost', false), '/medline/ws/query')
  assert.equal(searchEndpoint('192.0.2.1', true), '/medline/ws/query')
  const url = new URL(publicSearchUrl('  A & B?  '))
  assert.equal(url.origin + url.pathname, 'https://connect.medlineplus.gov/application')
  assert.deepEqual([...url.searchParams], [['mainSearchCriteria.v.dn', 'A & B?']])
})

test('only named HTTPS MedlinePlus pages become inline result links', () => {
  const item = (url) => `<document url="${url}"><content name="title">&lt;span&gt;X-rays&lt;/span&gt;</content><content name="fullSummary">Short &amp;amp; clear.</content></document>`
  const result = parseResults([
    'https://medlineplus.gov/xrays.html', 'https://medlineplus.gov.example.com/x',
    'https://user@medlineplus.gov/x', 'http://medlineplus.gov/x', 'javascript:alert(1)'
  ].map(item).join(''))
  assert.deepEqual(result, [{url:'https://medlineplus.gov/xrays.html', title:'X-rays', summary:'Short & clear.'}])
})

test('valid empty results differ from an unavailable API or HTML static fallback', async () => {
  const query = 'X-ray & MRI'
  const endpoint = searchEndpoint('yvve77.github.io', false)
  const empty = await search(query, async (url, options) => {
    assert.equal(new URL(url).origin + '/', endpoint)
    assert.equal(new URL(url).searchParams.get('term'), query)
    assert.equal(options.credentials, 'omit')
    assert.equal(options.referrerPolicy, 'no-referrer')
    return new Response('<nlmSearchResult><count>0</count><list/></nlmSearchResult>')
  }, endpoint)
  assert.deepEqual(empty, [])
  await assert.rejects(search(query, async () => new Response('<html lang="en"></html>'), endpoint), /unexpected response/)
  await assert.rejects(search(query, async () => new Response(null, {status:503}), endpoint), /503/)
})
