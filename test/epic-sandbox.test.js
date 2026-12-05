import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { beginSignIn, configFor, finishSignIn, FHIR_BASE, isEpicCallback, loadReports } from '../src/epic/sandbox.js'

const config = configFor('demo-client', '', 'http://localhost:5173/Waypoin-/?drop=1')
const session = { token: 'sample-token', patient: 'test-patient', expiresAt: Date.now() + 100000 }
function memoryStorage() {
  const map = new Map()
  return { map, setItem: (k, v) => map.set(k, v), getItem: k => map.get(k), removeItem: k => map.delete(k) }
}
function response(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}
function report(id, patient = session.patient) {
  return { resourceType: 'DiagnosticReport', id, subject: { reference: 'Patient/' + patient },
    category: [{ coding: [{ display: 'Imaging' }] }], code: { text: 'Ultrasound' },
    status: 'final', issued: '2026-11-01T12:00:00Z', conclusion: 'Do not show', presentedForm: [{ data: 'OMITTED' }] }
}
function bundle(resources = [], next) {
  return { resourceType: 'Bundle', type: 'searchset', entry: resources.map(resource => ({ resource })),
    link: next ? [{ relation: 'next', url: next }] : [] }
}

test('callback stays at the configured app origin and path', () => {
  assert.equal(config.redirectUri, 'http://localhost:5173/Waypoin-/')
  assert.equal(isEpicCallback('?foo=bar'), false)
  assert.equal(isEpicCallback('?error=access_denied&state=opaque'), true)
  assert.throws(() => configFor('', '', config.redirectUri))
  assert.throws(() => configFor('c', 'https://unrelated.example/cb', config.redirectUri))
  assert.throws(() => configFor('c', '', 'http://example.com/'))
})

test('public client uses patient search scope, S256 and validated one-time exchange', async () => {
  const storage = memoryStorage()
  const start = new URL(await beginSignIn(config, storage))
  assert.equal(start.origin, 'https://fhir.epic.com')
  const params = start.searchParams
  const saved = JSON.parse([...storage.map.values()][0])
  assert.equal(params.get('aud'), FHIR_BASE)
  assert.equal(params.get('scope'), 'launch/patient patient/DiagnosticReport.s')
  assert.equal(params.get('code_challenge'), createHash('sha256').update(saved.verifier).digest('base64url'))
  assert.equal(params.get('code_challenge_method'), 'S256')
  const callback = config.redirectUri + '?code=returned&state=' + params.get('state')
  let sendCount = 0
  const fetcher = async (url, opts) => {
    sendCount++
    assert.equal(url, 'https://fhir.epic.com/interconnect-fhir-oauth/oauth2/token')
    assert.equal(opts.body.get('code_verifier'), saved.verifier)
    assert.equal(opts.body.has('client_secret'), false)
    return response({ access_token: session.token, token_type: 'Bearer', scope: 'launch/patient patient/DiagnosticReport.rs', patient: session.patient })
  }
  await assert.rejects(finishSignIn(config, callback.replace(params.get('state'), 'unrelated'), storage, fetcher))
  await assert.rejects(finishSignIn(config, callback.replace('Waypoin-/', 'other/'), storage, fetcher))
  const grant = await finishSignIn(config, callback, storage, fetcher)
  assert.equal(grant.patient, session.patient)
  assert.equal(grant.token, session.token)
  assert.equal(storage.map.size, 0)
  await assert.rejects(finishSignIn(config, callback, storage, fetcher))
  assert.equal(sendCount, 1)
})

test('denial, missing permission and expired transaction never create a usable session', async () => {
  for (const scenario of ['denied', 'expired', 'permission']) {
    const store = memoryStorage()
    const state = new URL(await beginSignIn(config, store)).searchParams.get('state')
    if (scenario === 'expired') {
      const [key, value] = [...store.map][0]
      store.setItem(key, JSON.stringify({ ...JSON.parse(value), started: 0 }))
    }
    const callback = config.redirectUri + '?state=' + state + (scenario === 'denied' ? '&error=access_denied' : '&code=test')
    let calls = 0
    await assert.rejects(finishSignIn(config, callback, store, () => {
      calls++
      return response({ token_type: 'Bearer', access_token: 'sample', patient: 'test', scope: 'launch/patient' })
    }))
    assert.equal(calls, scenario === 'permission' ? 1 : 0)
  }
})

test('reads patient-scoped metadata, deduplicates pages and drops findings and unmatched patients', async () => {
  let calls = 0
  const next = FHIR_BASE + '/DiagnosticReport?cursor=2'
  const data = await loadReports(session, { fetcher: async (url, opts) => {
    assert.equal(opts.headers.Authorization, 'Bearer ' + session.token)
    assert.equal(opts.redirect, 'error')
    assert.equal(opts.cache, 'no-store')
    if (++calls === 1) {
      assert.equal(new URL(url).searchParams.get('patient'), session.patient)
      return response(bundle([report('first'), report('foreign', 'other')], next))
    }
    assert.equal(url, next)
    return response(bundle([report('first'), report('second')]))
  } })
  assert.equal(data.partial, true)
  assert.deepEqual(data.reports.map(x => x.id), ['first', 'second'])
  assert.deepEqual(data.reports[0], { id: 'first', title: 'Ultrasound', category: 'Imaging', status: 'final', date: '2026-11-01T12:00:00Z' })
})

test('stops on unsafe, cross-patient, or cyclic paging links before another request', async () => {
  for (const next of ['https://unrelated.example/?next=1', FHIR_BASE + '/Patient',
    FHIR_BASE + '/DiagnosticReport?patient=another', FHIR_BASE + '/DiagnosticReport?patient=' + session.patient]) {
    let calls = 0
    const results = await loadReports(session, { fetcher: async () => {
      calls++
      return response(bundle([report('allowed')], next))
    } })
    assert.equal(calls, 1)
    assert.equal(results.partial, true)
    assert.equal(results.reports.length, 1)
  }
})

test('empty, denied, expired, and partially loaded lists remain distinguishable', async () => {
  assert.deepEqual(await loadReports(session, { fetcher: () => response(bundle()) }), { reports: [], partial: false })
  await assert.rejects(loadReports(session, { fetcher: () => response({}, 403) }), /allow report access/)
  await assert.rejects(loadReports({ ...session, expiresAt: 1 }, { fetcher: () => assert.fail('expired') }), /expired/)
  let calls = 0
  const data = await loadReports(session, { fetcher: () => {
    return ++calls === 1 ? response(bundle([report('first')], '?cursor=2')) : response({}, 503)
  } })
  assert.equal(data.partial, true)
  assert.equal(data.reports.length, 1)
})
