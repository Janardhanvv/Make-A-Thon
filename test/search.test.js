import assert from 'node:assert/strict'
import test from 'node:test'
import { parseResults, publicSearchUrl, search, searchEndpoint } from '../src/search/medline.js'
import { buildContext, tailor } from '../src/search/context.js'
import { highlightLink, shownSentence } from '../src/search/highlight.js'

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
  assert.deepEqual(result, [{url:'https://medlineplus.gov/xrays.html', title:'X-rays', altTitles:[], text:'Short & clear.', summary:'Short & clear.'}])
})

test('visible context ranks locally and source highlights contain only public wording', async () => {
  const data = {patient:{name:'FixtureName'}, groups:[{id:'g',label:'Imaging'}], inbox:[
    {id:'hidden', group:'g', kind:'result', title:'MRI', original:'SealedWord', plain:'UnseenWord'},
    {id:'opened', group:'g', kind:'result', title:'X-ray', original:'ExampleWord'}
  ]}
  const areas = buildContext({data, settings:{}, opened:{opened:true}})
  assert.ok(areas[0].words.has('exampleword'))
  for (const word of ['fixturename','sealedword','unseenword']) assert.ok(!areas[0].words.has(word))
  const xml = '<nlmSearchResult><count>1</count><document url="https://medlineplus.gov/xrays.html">'
    + '<content name="title">X-rays</content><content name="altTitle">Radiography</content>'
    + '<content name="FullSummary">An X-ray makes pictures.</content></document></nlmSearchResult>'
  const items = await search('Radiography', async url => {
    assert.deepEqual([...new URL(url).searchParams], [['db','healthTopics'],['term','Radiography'],['retmax','5']])
    return new Response(xml)
  }, 'https://relay.example/')
  const [result] = tailor(items, 'Radiography', areas)
  assert.equal(result.rank, 2)
  assert.deepEqual(result.altTitles, ['Radiography'])
  assert.equal(highlightLink(result.url, shownSentence(result)),
    'https://medlineplus.gov/xrays.html#:~:text=An%20X%2Dray%20makes%20pictures.')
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

test('a link highlights the displayed source definition even when a different sentence matches the search', async () => {
  const definition = 'Ultrasound is a type of imaging.'
  const xml = '<nlmSearchResult><count>1</count><document url="https://medlineplus.gov/ultrasound.html">'
    + '<content name="title">Ultrasound</content><content name="FullSummary">This page mentions an echo. '
    + definition + '</content></document></nlmSearchResult>'
  const [result] = await search('echo', async () => new Response(xml), '/medline/ws/query')
  assert.equal(result.match, 'This page mentions an echo.')
  assert.equal(result.defined, true)
  assert.equal(result.summary, definition)
  assert.equal(decodeURIComponent(highlightLink(result.url, shownSentence(result)).split('#:~:text=')[1]), definition)
})
