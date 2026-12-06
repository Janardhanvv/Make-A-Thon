// Health topic search using the National Library of Medicine's MedlinePlus
// web service: https://medlineplus.gov/about/developers/webservices/
const ENDPOINT = 'https://wsearch.nlm.nih.gov/ws/query';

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

function shorten(text, max = 420) {
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(' ', max)) + '…';
}

function parseResults(xml) {
  const results = [];
  for (const [, url, body] of xml.matchAll(/<document\b[^>]*\burl="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)) {
    const field = (name) => {
      const found = body.match(new RegExp(`<content name="${name}">([\\s\\S]*?)</content>`));
      return found ? toText(found[1]) : '';
    };
    results.push({ url: decode(url), title: field('title'), summary: shorten(field('FullSummary')) });
  }
  return results;
}

async function search(term) {
  const url = `${ENDPOINT}?${new URLSearchParams({ db: 'healthTopics', term, retmax: '5' })}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`MedlinePlus returned ${response.status}`);
  return parseResults(await response.text());
}

module.exports = { search, parseResults };
