import { byRelevance } from './relevance.js'
import { describe } from './describe.js'

// Health topic search using the National Library of Medicine's MedlinePlus
// web service: https://medlineplus.gov/about/developers/webservices/
// Address of the hosted relay (see relay/README.md). If emptied, search only
// works with the local relay in vite.config.js.
const RELAY_URL = 'https://waypoint-search.janardhanvasireddy.workers.dev/'
const ENDPOINT = RELAY_URL || '/medline/ws/query'

const ENTITIES = { lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', amp: '&' };

function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (match, name) => {
    if (name[0] !== '#') return ENTITIES[name] ?? match;
    const hex = name[1].toLowerCase() === 'x';
    return String.fromCodePoint(parseInt(name.slice(hex ? 2 : 1), hex ? 16 : 10));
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
  return brief.slice(0, brief.lastIndexOf(' ', max)) + '…';
}

export function parseResults(xml) {
  const results = [];
  for (const [, url, body] of xml.matchAll(/<document\b[^>]*\burl="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)) {
    const field = (name) => {
      const found = body.match(new RegExp(`<content name="${name}">([\\s\\S]*?)</content>`));
      return found ? toText(found[1]) : '';
    };
    const text = field('FullSummary');
    const altTitles = [...body.matchAll(/<content name="altTitle">([\s\S]*?)<\/content>/g)].map((a) => toText(a[1]));
    results.push({ url: decode(url), title: field('title'), altTitles, text, summary: shorten(text, field('title')) });
  }
  return results;
}

// MedlinePlus proposes a spelling when it thinks the words were mistyped.
export function parseSuggestion(xml) {
  const found = xml.match(/<spellingCorrection>([^<]*)<\/spellingCorrection>/);
  return found ? decode(found[1]).trim() : '';
}

export async function search(term) {
  const url = `${ENDPOINT}?${new URLSearchParams({ db: 'healthTopics', term, retmax: '5' })}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`MedlinePlus returned ${response.status}`);
  const xml = await response.text();
  const results = parseResults(xml).map((result) => describe(result, term));
  const suggestion = parseSuggestion(xml);
  return {
    results: byRelevance(results, term),
    suggestion: suggestion.toLowerCase() === term.toLowerCase() ? '' : suggestion,
  };
}
