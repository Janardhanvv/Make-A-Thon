// Health topic search using the National Library of Medicine's MedlinePlus
// web service: https://medlineplus.gov/about/developers/webservices/
// The Worker permits requests from the team's Pages origin (see relay/worker.js).
const RELAY_URL = 'https://waypoint-search.janardhanvasireddy.workers.dev/';

export function searchEndpoint(hostname, dev) {
  if (dev || ['localhost', '127.0.0.1', '[::1]'].includes(hostname)) return '/medline/ws/query';
  return hostname === 'yvve77.github.io' ? RELAY_URL : '';
}

export function publicSearchUrl(term) {
  const url = new URL('https://connect.medlineplus.gov/application');
  url.searchParams.set('mainSearchCriteria.v.dn', term.trim());
  return url.href;
}

function safeTopicUrl(value) {
  try {
    const url = new URL(value);
    if (!['https://medlineplus.gov', 'https://www.medlineplus.gov'].includes(url.origin)
        || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

const ENTITIES = { lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', amp: '&' };

function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (match, name) => {
    if (name[0] !== '#') return ENTITIES[name] ?? match;
    const hex = name[1].toLowerCase() === 'x';
    const code = parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10);
    return code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });
}

// Content arrives as XML-escaped HTML: unescape, drop tags, unescape again.
function toText(raw) {
  const html = decode(raw)
    .replace(/<\/?(p|li|ul|ol|br|h\d)\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '');
  return decode(html).replace(/\s+/g, ' ').trim();
}

function shorten(text, max = 420) {
  if (text.length <= max) return text;
  const space = text.lastIndexOf(' ', max);
  return text.slice(0, space > 0 ? space : max) + '…';
}

export function parseResults(xml) {
  const results = [];
  for (const [, url, body] of xml.matchAll(/<document\b[^>]*\burl="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)) {
    const field = (name) => {
      const found = body.match(new RegExp(`<content name="${name}">([\\s\\S]*?)</content>`, 'i'));
      return found ? toText(found[1]) : '';
    };
    const href = safeTopicUrl(decode(url));
    const title = field('title');
    if (href && title) results.push({ url: href, title, summary: shorten(field('FullSummary') || field('snippet')) });
  }
  return results;
}

export async function search(term, fetchResults = fetch, endpoint = searchEndpoint(globalThis.location?.hostname, import.meta.env?.DEV)) {
  if (!endpoint) throw new Error('This site has no search relay.');
  const url = `${endpoint}?${new URLSearchParams({ db: 'healthTopics', term, retmax: '5' })}`;
  const response = await fetchResults(url, { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  if (!response.ok) throw new Error(`MedlinePlus returned ${response.status}`);
  const xml = await response.text();
  if (!/<nlmSearchResult\b/.test(xml) || /<error\b/i.test(xml) || !/<count>\s*\d+\s*<\/count>/.test(xml)) {
    throw new Error('Search relay returned an unexpected response.');
  }
  return parseResults(xml);
}
