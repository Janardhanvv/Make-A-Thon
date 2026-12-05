// Orders results by how closely they match the search and says why each one is
// shown. Topics that only mention the words in separate places are left out.
const SKIP = new Set(['a', 'an', 'and', 'the', 'of', 'in', 'on', 'for', 'to', 'my', 'is', 'what'])

// "kidneys" and "kidney" should match each other.
const stem = word => (word.length > 4 && word.endsWith('ies') ? word.slice(0, -3) + 'y' : word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word)
export const words = text => (String(text).toLowerCase().match(/[a-z0-9]+/g) || []).map(stem)

function hasAll(text, wanted) {
  const found = new Set(words(text))
  return wanted.every(w => found.has(w))
}

function clip(sentence, max = 120) {
  return sentence.length <= max ? sentence : sentence.slice(0, sentence.lastIndexOf(' ', max)) + '…'
}

function explain(result, term, wanted) {
  if (hasAll(result.title, wanted)) return { rank: 1, why: `This topic is about “${term}”.` }
  const other = result.altTitles.find(t => hasAll(t, wanted))
  if (other) return { rank: 2, why: `This topic is also known as “${other}”.` }
  const sentence = result.text.split(/(?<=[.?!])\s+/).find(s => !s.endsWith('?') && hasAll(s, wanted))
  if (sentence) return { rank: 3, match: sentence, why: result.summary?.includes(sentence) ? "Mentions your search." : `Mentions your search: “${clip(sentence)}”` }
  return { rank: 4, why: 'Loosely related: your words do not appear together in this topic.' }
}

export function byRelevance(results, term) {
  const wanted = words(term).filter(w => !SKIP.has(w))
  if (!wanted.length) return results
  const explained = results
    .map(result => ({ ...result, ...explain(result, term, wanted) }))
    .sort((a, b) => a.rank - b.rank) // ties keep MedlinePlus's order
  const close = explained.filter(r => r.rank < 4)
  return close.length ? close : explained
}
