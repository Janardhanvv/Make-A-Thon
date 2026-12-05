// Builds a link that makes the browser scroll to a sentence and highlight it,
// using "text fragments" (#:~:text=). Browsers without support, or pages whose
// wording differs, simply open at the top.
const encode = words => encodeURIComponent(words.join(' ')).replace(/-/g, '%2D')

export function highlightLink(url, sentence) {
  const words = String(sentence || '').replace(/…$/, '').split(/\s+/).filter(Boolean)
  if (!words.length || url.includes('#')) return url
  // For a long sentence, give its start and end; that is less likely to break.
  const target = words.length > 12
    ? `${encode(words.slice(0, 5))},${encode(words.slice(-5))}`
    : encode(words)
  return `${url}#:~:text=${target}`
}

// The sentence to highlight: the description picked for the topic, otherwise the
// one quoted as mentioning the search,
// otherwise the first sentence of the summary.
export const shownSentence = result => result.anchor || result.match || result.summary.split(/(?<=[.?!])\s+/)[0]
