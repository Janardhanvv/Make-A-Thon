import { byRelevance } from './relevance.js'
import { describe } from './describe.js'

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

// A brief description: starts at the sentence that defines the topic if there is
// one, otherwise at the beginning. Leaves out the question headings
// ("What is asthma?") that MedlinePlus puts between paragraphs.
function shorten(text, title = '', max = 180) {
  const sentences = text.split(/(?<=[.?!])\s+/).filter((sentence) => sentence && !sentence.endsWith('?'));
  const name = title.toLowerCase();
  const defining = sentences.findIndex((sentence) => name && sentence.toLowerCase().replace(/^(a|an|the) /, '').startsWith(name));
  const start = Math.max(defining, 0);
  let brief = sentences[start] || '';
  const next = sentences[start + 1];
  if (next && brief.length + next.length < max) brief += ' ' + next;
  if (brief.length <= max) return brief;
  const space = brief.lastIndexOf(' ', max);
  return brief.slice(0, space > 0 ? space : max) + '…';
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
    if (!href || !title) continue;
    const text = field('FullSummary') || field('snippet');
    const altTitles = [...body.matchAll(/<content name="altTitle">([\s\S]*?)<\/content>/g)].map((a) => toText(a[1]));
    results.push({ url: href, title, altTitles, text, summary: shorten(text, title) });
  }
  return results;
}

// MedlinePlus proposes a spelling when it thinks the words were mistyped.
export function parseSuggestion(xml) {
  const found = xml.match(/<spellingCorrection>([^<]*)<\/spellingCorrection>/);
  return found ? decode(found[1]).trim() : '';
}

export async function searchWithSuggestion(term, fetchResults = fetch, endpoint = searchEndpoint(globalThis.location?.hostname, import.meta.env?.DEV)) {
  if (!endpoint) throw new Error('This site has no search relay.');
  const url = `${endpoint}?${new URLSearchParams({ db: 'healthTopics', term, retmax: '5' })}`;
  const response = await fetchResults(url, { signal: AbortSignal.timeout(8000), credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  if (!response.ok) throw new Error(`MedlinePlus returned ${response.status}`);
  const xml = await response.text();
  if (!/<nlmSearchResult\b/.test(xml) || /<error\b/i.test(xml) || !/<count>\s*\d+\s*<\/count>/.test(xml)) {
    throw new Error('Search relay returned an unexpected response.');
  }
  const results = parseResults(xml).map((result) => describe(result, term));
  const suggestion = parseSuggestion(xml);
  return {
    results: byRelevance(results, term),
    suggestion: suggestion.toLowerCase() === term.toLowerCase() ? '' : suggestion,
  };
}

// List-only callers can keep using the original search result shape.
export async function search(term, fetchResults, endpoint) {
  return (await searchWithSuggestion(term, fetchResults, endpoint)).results;
}
