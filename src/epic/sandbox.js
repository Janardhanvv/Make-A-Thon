// This client is intentionally confined to Epic's synthetic R4 environment.
export const FHIR_BASE = 'https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4'
const OAUTH_BASE = 'https://fhir.epic.com/interconnect-fhir-oauth/oauth2'
const TRANSACTION_KEY = 'waypoin.epic.sandbox.signin.v1'
const STATE_LIFETIME = 10 * 60 * 1000
const SCOPE = 'launch/patient patient/DiagnosticReport.s'
const NET = { cache: 'no-store', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' }

export function isEpicCallback(search) {
  const params = new URLSearchParams(search)
  return ['code', 'error', 'state'].some(key => params.has(key))
}

export function configFor(clientId, redirectUri, pageUrl) {
  const page = new URL(pageUrl)
  const redirect = new URL(redirectUri || page.origin + page.pathname)
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(redirect.hostname)
  if (redirect.origin !== page.origin || redirect.username || redirect.password ||
      redirect.search || redirect.hash || !(redirect.protocol === 'https:' || (loopback && redirect.protocol === 'http:'))) {
    throw new Error('Use an HTTPS callback on this app’s own site, or HTTP on localhost.')
  }
  if (!clientId?.trim()) throw new Error('The Epic sandbox client ID has not been configured.')
  return { clientId: clientId.trim(), redirectUri: redirect.href }
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export async function beginSignIn(config, storage, cryptoApi = globalThis.crypto) {
  const state = base64url(cryptoApi.getRandomValues(new Uint8Array(32)))
  const verifier = base64url(cryptoApi.getRandomValues(new Uint8Array(48)))
  const digest = await cryptoApi.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  storage.setItem(TRANSACTION_KEY, JSON.stringify({ state, verifier, started: Date.now() }))
  const url = new URL(OAUTH_BASE + '/authorize')
  url.search = new URLSearchParams({
    response_type: 'code', client_id: config.clientId, redirect_uri: config.redirectUri,
    state, aud: FHIR_BASE, scope: SCOPE, code_challenge: base64url(new Uint8Array(digest)),
    code_challenge_method: 'S256',
  })
  return url.href
}

export function forgetSignIn(storage) {
  storage.removeItem(TRANSACTION_KEY)
}

export async function finishSignIn(config, callbackUrl, storage, fetcher = fetch) {
  const url = new URL(callbackUrl)
  const params = url.searchParams
  const tx = JSON.parse(storage.getItem(TRANSACTION_KEY) || 'null')
  if (url.origin + url.pathname !== config.redirectUri || !tx || params.getAll('state').length !== 1 ||
      params.get('state') !== tx.state || !Number.isFinite(tx.started) ||
      Date.now() < tx.started || Date.now() - tx.started > STATE_LIFETIME) {
    throw new Error('We could not match this sign-in to this tab. Start a new connection.')
  }
  forgetSignIn(storage)
  if (params.has('error')) throw new Error('Epic sign-in was canceled or declined. You can try again.')
  if (params.getAll('code').length !== 1 || !params.get('code')) throw new Error('Epic returned no sign-in code. Connect again.')
  const response = await fetcher(OAUTH_BASE + '/token', {
    ...NET, method: 'POST', headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      grant_type: 'authorization_code', client_id: config.clientId, redirect_uri: config.redirectUri,
      code: params.get('code'), code_verifier: tx.verifier,
    }),
  })
  if (!response.ok) throw new Error('Epic could not finish sign-in. Check the registration and try again.')
  const data = await response.json()
  if (typeof data.access_token !== 'string' || !data.access_token || data.token_type?.toLowerCase() !== 'bearer' ||
      typeof data.patient !== 'string' || !/^[A-Za-z0-9.-]+$/.test(data.patient)) {
    throw new Error('Epic did not return a usable patient session. Connect again.')
  }
  if (typeof data.scope === 'string' && !data.scope.split(/\s+/).some(scope =>
    /^patient\/DiagnosticReport\.(?:read|[cruds]*s[cruds]*)$/.test(scope))) {
    throw new Error('Report access was not granted. You can reconnect to request it.')
  }
  const seconds = Number(data.expires_in ?? 300)
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error('Epic returned an expired session. Connect again.')
  return { token: data.access_token, patient: data.patient, expiresAt: Date.now() + seconds * 1000 }
}

function taggedValue(concept) {
  return concept?.text || concept?.coding?.find(code => code.display)?.display ||
    concept?.coding?.find(code => code.code)?.code
}

function projectReport(report, patient) {
  const target = 'Patient/' + patient
  const ref = report.subject?.reference
  if (typeof ref !== 'string') return null
  const normalized = ref.replace(/\/_history\/[A-Za-z0-9.-]+$/, '')
  if (normalized !== target && normalized !== FHIR_BASE + '/' + target) return null
  if (typeof report.id !== 'string' || !report.id) return null
  return {
    id: report.id, title: taggedValue(report.code) || 'Unnamed report',
    category: report.category?.map(taggedValue).filter(Boolean).join(', ') || 'Category unavailable',
    date: report.effectiveDateTime || report.effectivePeriod?.start || report.issued || '',
    status: report.status || 'unavailable',
  }
}

function nextPage(href, current, patient) {
  if (typeof href !== 'string' || !href) throw new Error()
  const url = new URL(href, current)
  const base = new URL(FHIR_BASE)
  if (url.origin !== base.origin || url.username || url.password || url.hash ||
      ![base.pathname + '/DiagnosticReport', base.pathname, base.pathname + '/'].includes(url.pathname) ||
      url.searchParams.getAll('patient').some(id => id !== patient)) throw new Error()
  return url.href
}

export async function loadReports(session, { fetcher = fetch, signal } = {}) {
  const start = new URL(FHIR_BASE + '/DiagnosticReport')
  start.searchParams.set('patient', session.patient)
  let url = start.href
  const seen = new Set()
  const reports = new Map()
  let partial = false
  while (url && seen.size < 20 && !seen.has(url)) {
    const firstPage = seen.size === 0
    seen.add(url)
    try {
      if (Date.now() >= session.expiresAt) throw new Error('Your session expired. Disconnect and sign in again.')
      const res = await fetcher(url, {
        ...NET, headers: { Accept: 'application/fhir+json', Authorization: 'Bearer ' + session.token }, signal,
      })
      if (res.status === 401) throw new Error('Your session expired. Disconnect and sign in again.')
      if (res.status === 403) throw new Error('Epic did not allow report access. Check the app registration and consent.')
      if (!res.ok) throw new Error('Epic could not return the report list. Try again.')
      const bundle = await res.json()
      if (bundle.resourceType !== 'Bundle' || bundle.type !== 'searchset' || !Array.isArray(bundle.entry ?? [])) {
        throw new Error('Epic returned an unreadable report list. Try again.')
      }
      for (const entry of bundle.entry || []) {
        const resource = entry.resource
        if (resource?.resourceType === 'OperationOutcome') {
          if (resource.issue?.some(issue => ['fatal', 'error', 'warning'].includes(issue.severity))) partial = true
          continue
        }
        if (resource?.resourceType !== 'DiagnosticReport' || entry.search?.mode === 'include') continue
        const report = projectReport(resource, session.patient)
        if (report) reports.set(report.id, report)
        else partial = true
      }
      const next = bundle.link?.find(link => link.relation === 'next')
      if (next) {
        try { url = nextPage(next.url, url, session.patient) } catch { partial = true; url = '' }
      } else url = ''
    } catch (error) {
      if (signal?.aborted || firstPage) throw error
      partial = true
      break
    }
  }
  return { reports: [...reports.values()], partial: partial || Boolean(url) }
}
